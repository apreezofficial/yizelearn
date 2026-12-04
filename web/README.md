# yizelearn web

Next.js website connected to the yizelearn API. Production screens do not use sample catalogue, account, progress or certificate data.

```sh
npm ci
npm run dev -- --port 3003
```

Set `API_URL` as described in `.env.example`. The canonical public origin is fixed to `https://yizelearn.com`. Server reads call the backend directly; browser calls use the `/yz` reverse proxy.

See [the web integration audit](docs/WEB_API_INTEGRATION.md) for endpoint coverage, testing and current backend gaps. `npm run audit:api` checks the live API without creating or modifying records. A 404 or empty response is shown honestly in the UI, not replaced with mock content.
