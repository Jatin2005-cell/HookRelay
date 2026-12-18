
import { getDeliveryHistory } from "../services/delivery.service.js";

export async function listDeliveryHistory(req, res, next) {
  try {
    const result = await getDeliveryHistory({
      ...req.query,
      endpointId: req.query.endpointId,
    });

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}
