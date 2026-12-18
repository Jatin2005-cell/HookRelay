
import { Router } from "express";

import {
  registerEndpoint,
  listEndpoints,
  getEndpoint,
  editEndpoint,
  removeEndpoint,
} from "../controllers/endpoint.controller.js";

import { apiKeyAuth } from "../middleware/apiKeyAuth.js";

const router = Router();

router.use(apiKeyAuth);

router.get("/", listEndpoints);
router.post("/", registerEndpoint);

router.get("/:id", getEndpoint);
router.patch("/:id", editEndpoint);
router.delete("/:id", removeEndpoint);

export default router;
