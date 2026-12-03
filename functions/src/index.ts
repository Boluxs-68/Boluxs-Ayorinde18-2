import { onMessagePublished } from "firebase-functions/v2/pubsub";
import { onRequest } from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import * as admin from "firebase-admin";

// Initialize Firebase Admin SDK
if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

// Admin notification recipients and threshold parameters
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "ayorinde18@gmail.com";
const TARGET_PROJECT_ID = process.env.GCP_PROJECT_ID || "argon-respect-rq6d2";
const BUDGET_ALERT_THRESHOLD_PERCENT = 80.0; // 80% daily budget limit

interface GcpBillingPubSubPayload {
  budgetDisplayName?: string;
  costAmount?: number;
  costIntervalStart?: string;
  budgetAmount?: number;
  budgetAmountType?: string;
  currencyCode?: string;
}

/**
 * Helper to process Google Cloud Billing budget consumption data and record
 * alerts to Firestore when consumption exceeds the 80% daily threshold.
 */
async function evaluateBudgetConsumption(
  payload: GcpBillingPubSubPayload,
  sourceTrigger: "pubsub" | "http_webhook"
) {
  const costAmount = Number(payload.costAmount ?? 0);
  const budgetAmount = Number(payload.budgetAmount ?? 500);
  const currencyCode = payload.currencyCode || "USD";
  const budgetName = payload.budgetDisplayName || "Google Cloud 24/7 Production Daily Budget";

  if (budgetAmount <= 0) {
    logger.warn("[Budget Monitor] Invalid budget amount received:", budgetAmount);
    return { success: false, reason: "Invalid budgetAmount" };
  }

  const consumptionPercent = +((costAmount / budgetAmount) * 100).toFixed(2);
  logger.info(
    `[Budget Monitor] Evaluated GCP Spend: $${costAmount.toFixed(2)} / $${budgetAmount.toFixed(2)} ${currencyCode} (${consumptionPercent}%) via ${sourceTrigger}`
  );

  // Check if spend exceeds 80% of daily limit
  if (consumptionPercent >= BUDGET_ALERT_THRESHOLD_PERCENT) {
    const alertId = `ALERT-GCP-BUDGET-${Date.now()}`;
    const severity: "WARNING" | "CRITICAL" = consumptionPercent >= 100 ? "CRITICAL" : "WARNING";

    const alertDoc = {
      id: alertId,
      costAmount,
      budgetAmount,
      consumptionPercent,
      thresholdExceededPercent: BUDGET_ALERT_THRESHOLD_PERCENT,
      currencyCode,
      budgetName,
      projectId: TARGET_PROJECT_ID,
      severity,
      notifiedAdminEmail: ADMIN_EMAIL,
      acknowledged: false,
      timestamp: new Date().toISOString(),
      sourceFunction: sourceTrigger,
      recommendation:
        consumptionPercent >= 100
          ? `CRITICAL: Google Cloud daily budget limit ($${budgetAmount.toFixed(2)}) fully exhausted! Auto-activate trading circuit breaker or throttle secondary WebSocket/RPC connections.`
          : `WARNING: Daily project spend has crossed 80% ($${costAmount.toFixed(2)} of $${budgetAmount.toFixed(2)}). Admin toast notification triggered.`,
    };

    // Record alert in Firestore collection for real-time toast notification delivery
    await db.collection("budgetAlerts").doc(alertId).set(alertDoc);

    logger.warn(
      `🚨 [BUDGET ALERT TRIGGERED] Spend: $${costAmount.toFixed(2)} (${consumptionPercent}% of $${budgetAmount.toFixed(2)} limit). Alert recorded: ${alertId}`
    );

    return {
      success: true,
      alertTriggered: true,
      alertId,
      consumptionPercent,
      costAmount,
      budgetAmount,
    };
  }

  return {
    success: true,
    alertTriggered: false,
    consumptionPercent,
    costAmount,
    budgetAmount,
  };
}

/**
 * 1. Google Cloud Pub/Sub Budget Alert Cloud Function
 * Triggered automatically by Google Cloud Billing Budget notifications published to 'gcp-budget-alerts'.
 */
export const monitorGcpBudgetPubSub = onMessagePublished(
  {
    topic: "gcp-budget-alerts",
    region: "europe-west2",
  },
  async (event) => {
    try {
      const dataStr = Buffer.from(event.data.message.data, "base64").toString("utf-8");
      const payload: GcpBillingPubSubPayload = JSON.parse(dataStr);
      await evaluateBudgetConsumption(payload, "pubsub");
    } catch (err: any) {
      logger.error("[Budget PubSub Error] Failed to parse budget event:", err);
    }
  }
);

/**
 * 2. HTTP Webhook Cloud Function for Google Cloud Billing / Monitoring Agents
 * Allows external billing webhooks and automated monitoring services to trigger budget evaluations.
 */
export const monitorGcpBudgetWebhook = onRequest(
  {
    region: "europe-west2",
    cors: true,
  },
  async (req, res) => {
    if (req.method !== "POST" && req.method !== "GET") {
      res.status(405).json({ error: "Method Not Allowed" });
      return;
    }

    try {
      const payload: GcpBillingPubSubPayload =
        req.method === "POST"
          ? req.body
          : {
              costAmount: Number(req.query.costAmount || 420.5),
              budgetAmount: Number(req.query.budgetAmount || 500.0),
              currencyCode: String(req.query.currencyCode || "USD"),
              budgetDisplayName: String(req.query.budgetDisplayName || "Google Cloud Daily Budget"),
            };

      const result = await evaluateBudgetConsumption(payload, "http_webhook");
      res.status(200).json({
        success: true,
        message: result.alertTriggered
          ? `Budget consumption exceeded 80% threshold (${result.consumptionPercent}%). Alert recorded in Firestore.`
          : `Budget consumption is healthy (${result.consumptionPercent}% of limit).`,
        result,
      });
    } catch (err: any) {
      logger.error("[Budget Webhook Error]", err);
      res.status(500).json({ error: err.message || "Internal server error" });
    }
  }
);
