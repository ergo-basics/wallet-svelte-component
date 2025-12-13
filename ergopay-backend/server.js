import express from "express";
import cors from "cors";

const app = express();
app.use(
  cors({
    origin: [
      "https://4k3gq417-5173.inc1.devtunnels.ms/",
      "http://localhost:5173",
      "http://127.0.0.1:5173",
      "http://172.22.31.114:5173",
      //add your public tunnel URL here if needed
    ], // Allow the dev tunnel, local dev, LAN IP, and public tunnel
    credentials: true,
  })
);

const PORT = Number(process.env.PORT || 8080);

// sessionId -> { address, updatedAt }
const sessions = new Map();
const SESSION_TTL_MS = 60 * 60 * 1000; // 1h

function cleanupExpired() {
  const now = Date.now();
  for (const [sessionId, value] of sessions.entries()) {
    if (!value?.updatedAt || now - value.updatedAt > SESSION_TTL_MS) {
      sessions.delete(sessionId);
    }
  }
}

setInterval(cleanupExpired, 60_000).unref();

// Health check
app.get("/", (_req, res) => {
  res.type("text/plain").send("ergopay-backend OK");
});

// Frontend polls this
app.get("/getUserAddress/:sessionId", (req, res) => {
  const { sessionId } = req.params;
  const entry = sessions.get(sessionId);
  res.type("text/plain").send(entry?.address || "");
});

// Wallet app calls this via ergopay://... (the wallet replaces #P2PK_ADDRESS#)
app.get("/setAddress/:sessionId/:address", (req, res) => {
  const { sessionId, address } = req.params;

  // Minimal “ErgoPayResponse” shape; wallet apps accept this.
  sessions.set(sessionId, { address, updatedAt: Date.now() });

  res.json({
    address,
    messageSeverity: "INFORMATION",
    message: `Connected to your address ${address}. You can now return to the dApp.`,
  });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`ErgoPay backend listening on http://0.0.0.0:${PORT}`);
  console.log("Endpoints:");
  console.log("  GET /setAddress/:sessionId/:address");
  console.log("  GET /getUserAddress/:sessionId");
});
