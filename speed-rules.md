# Performance & Optimization Rules (speed-rules.md)

Always follow these five performance rules when generating, modifying, or reviewing code for this project. Do not skip these optimizations even during initial prototyping.

## 1. Database: Indexing & Avoiding N+1 Queries
- **Index frequently queried columns.** Whenever creating or altering database tables, explicitly add indexes on foreign keys, lookup columns (e.g. email, slug, user_id, status), and columns frequently used in WHERE, JOIN, or ORDER BY clauses.
- **Prevent N+1 queries.** Never run database queries inside loops. Use JOINs, eager loading, or batch queries (`WHERE id IN (...)`) to fetch related records in one or a minimal number of requests.
- **Select only needed fields.** Avoid `SELECT *` in production queries; specify only the columns required by the view or API response.

## 2. Pagination
- **Never return unbounded lists.** Every list endpoint or query that can grow over time must be paginated.
- **Default page limits.** Enforce a sensible default page size (e.g. `LIMIT 20 OFFSET 0`, or cursor-based) and a maximum cap (e.g. 100 items per request).
- **Frontend controls.** Pair paginated endpoints with pagination controls, "Load more" buttons, or infinite scroll.

## 3. Images: Optimization & Lazy Loading
- **Compress & resize uploads.** Never serve raw, full-size user-uploaded images. Resize to display dimensions and compress on upload or via an image CDN.
- **Use modern formats.** Serve WebP (or AVIF) instead of heavy PNG/JPEG.
- **Enable lazy loading.** Add `loading="lazy"` (and `decoding="async"`) to all below-the-fold `<img>` elements.

## 4. Caching
- **Cache static & rarely changing data** (categories, site settings, navigation, public reference lists) instead of querying on every request.
- **Use appropriate cache layers** with a clear TTL and an invalidation strategy when the data is updated.
- **HTTP caching.** Set appropriate `Cache-Control` headers for static assets and cacheable API responses.

## 5. Skeleton Loading (Perceived Performance)
- **No blank screens.** Never leave an empty screen or unresponsive UI while waiting for async data.
- **Use skeleton placeholders** matching the layout of the incoming content, then swap in real data.
- **Graceful fallbacks.** Always handle loading, empty, and error states explicitly in every data-fetching component.
