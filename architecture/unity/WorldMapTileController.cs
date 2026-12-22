using System;
using System.Collections.Generic;
using UnityEngine;

namespace ThroneOfSands.WorldMap
{
    [Serializable]
    public struct WorldCoord
    {
        public float X;
        public float Y;
        public Vector2Int ToChunk(int chunkSize) =>
            new Vector2Int(Mathf.FloorToInt(X / chunkSize), Mathf.FloorToInt(Y / chunkSize));
    }

    [Serializable]
    public class MarchRenderData
    {
        public string MarchId;
        public Vector2 StartWorld;
        public Vector2 TargetWorld;
        public double StartedAtUnix;
        public double EndsAtUnix;
        public bool IsRally;
        public bool IsFriendly;
        public bool IsGather;
    }

    /// <summary>
    /// Unity URP Mobile-first World Map Tile & March Line Controller.
    /// Streams visible spatial chunks (interest management), animates curved Bezier
    /// march paths with scrolling directional arrows, and handles pan/pinch camera input.
    /// </summary>
    public class WorldMapTileController : MonoBehaviour
    {
        [Header("Spatial Chunk Settings")]
        [SerializeField] private int chunkSize = 250;
        [SerializeField] private int visibleChunkRadius = 1; // 3x3 active chunk grid
        [SerializeField] private GameObject tilePrefab;
        [SerializeField] private LineRenderer marchLinePrefab;

        [Header("Desert Gold & Lapis Lazuli Palette")]
        [SerializeField] private Color friendlyGatherColor = new Color(0.41f, 0.83f, 0.57f);
        [SerializeField] private Color friendlyRallyColor = new Color(0.35f, 0.64f, 0.91f);
        [SerializeField] private Color enemyMarchColor = new Color(0.94f, 0.27f, 0.27f);

        [Header("Camera Bounds & Inertia")]
        [SerializeField] private Camera mapCamera;
        [SerializeField] private Vector2 worldBounds = new Vector2(1000f, 1000f);
        [SerializeField] private float minOrthoSize = 40f;
        [SerializeField] private float maxOrthoSize = 180f;

        private Vector2Int _lastCenterChunk = new Vector2Int(-999, -999);
        private readonly Dictionary<Vector2Int, GameObject> _loadedChunks = new();
        private readonly Dictionary<string, LineRenderer> _activeMarches = new();
        private Vector3 _panVelocity;
        private Vector2 _lastPointerWorld;

        public event Action<Vector2Int> OnChunkSubscriptionChanged;

        private void Awake()
        {
            if (mapCamera == null) mapCamera = Camera.main;
        }

        private void Update()
        {
            HandleTouchAndMouseCamera();
            UpdateChunkStreaming();
            AnimateMarchScrollOffsets();
        }

        private void UpdateChunkStreaming()
        {
            Vector3 pos = mapCamera.transform.position;
            Vector2Int currentChunk = new Vector2Int(
                Mathf.FloorToInt(pos.x / chunkSize),
                Mathf.FloorToInt(pos.z / chunkSize)
            );

            if (currentChunk == _lastCenterChunk) return;
            _lastCenterChunk = currentChunk;

            var needed = new HashSet<Vector2Int>();
            for (int dx = -visibleChunkRadius; dx <= visibleChunkRadius; dx++)
            {
                for (int dy = -visibleChunkRadius; dy <= visibleChunkRadius; dy++)
                {
                    needed.Add(new Vector2Int(currentChunk.x + dx, currentChunk.y + dy));
                }
            }

            // Unload chunks leaving interest radius
            var toRemove = new List<Vector2Int>();
            foreach (var kv in _loadedChunks)
            {
                if (!needed.Contains(kv.Key))
                {
                    Destroy(kv.Value);
                    toRemove.Add(kv.Key);
                }
            }
            foreach (var key in toRemove) _loadedChunks.Remove(key);

            // Spawn newly visible chunk containers & request deltas from WebSocket gateway
            foreach (var chunk in needed)
            {
                if (_loadedChunks.ContainsKey(chunk)) continue;
                var go = Instantiate(
                    tilePrefab,
                    new Vector3(chunk.x * chunkSize + chunkSize * 0.5f, 0f, chunk.y * chunkSize + chunkSize * 0.5f),
                    Quaternion.identity,
                    transform
                );
                go.name = $"Chunk_{chunk.x}_{chunk.y}";
                _loadedChunks[chunk] = go;
                OnChunkSubscriptionChanged?.Invoke(chunk);
            }
        }

        public void SyncMarchLine(MarchRenderData data)
        {
            if (!_activeMarches.TryGetValue(data.MarchId, out var lr))
            {
                lr = Instantiate(marchLinePrefab, transform);
                lr.positionCount = 16;
                _activeMarches[data.MarchId] = lr;
            }

            Color lineCol = data.IsGather
                ? friendlyGatherColor
                : data.IsRally
                ? friendlyRallyColor
                : enemyMarchColor;
            lr.startColor = lineCol;
            lr.endColor = lineCol;
            lr.widthMultiplier = data.IsRally ? 1.6f : 1.0f;

            // Gentle elevated quadratic Bezier arc for isometric readability
            Vector3 p0 = new Vector3(data.StartWorld.x, 1.2f, data.StartWorld.y);
            Vector3 p2 = new Vector3(data.TargetWorld.x, 1.2f, data.TargetWorld.y);
            Vector3 p1 = Vector3.Lerp(p0, p2, 0.5f) + Vector3.up * 12f;

            for (int i = 0; i < 16; i++)
            {
                float t = i / 15f;
                float u = 1f - t;
                Vector3 pt = (u * u) * p0 + (2f * u * t) * p1 + (t * t) * p2;
                lr.SetPosition(i, pt);
            }
        }

        public void RemoveMarchLine(string marchId)
        {
            if (_activeMarches.TryGetValue(marchId, out var lr))
            {
                Destroy(lr.gameObject);
                _activeMarches.Remove(marchId);
            }
        }

        private void AnimateMarchScrollOffsets()
        {
            float offset = -Time.time * 1.4f;
            foreach (var lr in _activeMarches.Values)
            {
                if (lr.material != null)
                {
                    lr.material.mainTextureOffset = new Vector2(offset, 0f);
                }
            }
        }

        private void HandleTouchAndMouseCamera()
        {
            if (Input.touchCount == 2)
            {
                Touch t0 = Input.GetTouch(0);
                Touch t1 = Input.GetTouch(1);
                float prevDist = (t0.position - t0.deltaPosition - (t1.position - t1.deltaPosition)).magnitude;
                float currDist = (t0.position - t1.position).magnitude;
                float delta = prevDist - currDist;
                mapCamera.orthographicSize = Mathf.Clamp(
                    mapCamera.orthographicSize + delta * 0.12f,
                    minOrthoSize,
                    maxOrthoSize
                );
                return;
            }

            if (Input.GetMouseButtonDown(0))
            {
                _lastPointerWorld = Input.mousePosition;
                _panVelocity = Vector3.zero;
            }
            else if (Input.GetMouseButton(0))
            {
                Vector2 delta = (Vector2)Input.mousePosition - _lastPointerWorld;
                _lastPointerWorld = Input.mousePosition;
                float scale = mapCamera.orthographicSize * 0.008f;
                Vector3 move = new Vector3(-delta.x * scale, 0f, -delta.y * scale);
                mapCamera.transform.position = ClampToWorld(mapCamera.transform.position + move);
                _panVelocity = move;
            }
            else if (_panVelocity.sqrMagnitude > 0.001f)
            {
                mapCamera.transform.position = ClampToWorld(mapCamera.transform.position + _panVelocity);
                _panVelocity *= 0.90f;
            }

            float scroll = Input.mouseScrollDelta.y;
            if (Mathf.Abs(scroll) > 0.01f)
            {
                mapCamera.orthographicSize = Mathf.Clamp(
                    mapCamera.orthographicSize - scroll * 8f,
                    minOrthoSize,
                    maxOrthoSize
                );
            }
        }

        private Vector3 ClampToWorld(Vector3 target)
        {
            target.x = Mathf.Clamp(target.x, 40f, worldBounds.x - 40f);
            target.z = Mathf.Clamp(target.z, 40f, worldBounds.y - 40f);
            return target;
        }
    }
}
