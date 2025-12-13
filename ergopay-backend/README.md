# ErgoPay minimal backend (connect only)

This backend is required for ErgoPay wallet *connection* (getting the user address into the web UI).

It implements:
- `GET /setAddress/:sessionId/#P2PK_ADDRESS#` (wallet app calls this)
- `GET /getUserAddress/:sessionId` (frontend polls this)

## Run

```bash
cd ergopay-backend
npm install
npm start
```

Expose this server to your phone (same Wi‑Fi LAN IP or a tunnel).

Example LAN URL:
- `http://192.168.0.10:8080/`

## Note about signing

Signing transactions via ErgoPay requires *additional* backend endpoints that return an `ErgoPayResponse` with `reducedTx` (base64url) and optionally `replyTo`.
This folder only provides the minimal connect flow.
