# הפלאפל של הסודן — שמירת הזמנות

A standalone Hebrew food-ordering website and D1 database API for the user's existing falafel storefront at https://username1113.github.io/sudan-falafel/.

The declared product is food ordering: visitors customize falafel meals and submit pickup requests. Orders are persisted in D1 and can be managed through a private shop dashboard. The original GitHub Pages storefront remains unchanged. This project has no AI generation, video generation, image styling, studio, or media-credit features.

Public UI: root SSR route and public/order. APIs: /api/health, /api/orders, /api/orders/:id. Private management: /api/admin/* guarded by hashed 24-hour HttpOnly sessions. Initial shop access key is created by cryptographic randomness on the first order POST and is only retrievable through the authenticated owner database console. No public route exposes it.

Storage is provisioned by app/app.manifest.json with db:true. Additive schema in app/migrations/0002_orders.sql.
