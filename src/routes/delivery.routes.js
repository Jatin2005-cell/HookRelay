
import { Router } from "express";
import { listDeliveryHistory } from "../controllers/delivery.controller.js";
import { apiKeyAuth } from "../middleware/apiKeyAuth.js";

const router = Router();

router.use(apiKeyAuth);
router.get("/", listDeliveryHistory);

export default router;
