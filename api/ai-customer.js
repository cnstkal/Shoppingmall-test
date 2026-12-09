export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const accessToken = process.env.AI_SIM_ACCESS_TOKEN;
  if (!accessToken || req.headers["x-simulator-token"] !== accessToken) return res.status(401).json({ error: "시뮬레이터 인증이 필요합니다." });
  const body = req.body || {};
  const key = String(body.apiKey || process.env.GEMINI_API_KEY || "").trim();
  if (!key) return res.status(400).json({ error: "관리자 페이지에 Gemini API 키를 입력해주세요." });
  const customer = body.customer || {};
  const products = Array.isArray(body.availableProducts) ? body.availableProducts.slice(0, 20) : [];
  const stage = String(body.stage || "shopping");
  const product = body.product || null;
  const weather = body.weather || { label: "날씨 정보 없음", effect: 0 };
  const prompt = [
    "너는 한국 온라인 굿즈 쇼핑몰을 실제 사람처럼 이용하는 가상 고객 에이전트야.",
    "고객 프로필과 최근 기억을 바탕으로 이번 방문에서 자연스럽고 일관된 행동 하나를 결정해.",
    "반드시 JSON 객체 하나만 반환해. 마크다운이나 설명은 쓰지 마.",
    "허용 action: purchase, cart, leave, browse, question, review, payment_failed.",
    "구매 가능 여부는 예산, 상품 가격, 성격, 이전 구매 기억을 고려해. 항상 구매하지 말고 현실적인 확률로 결정해.",
    "question/review일 때는 자연스러운 한국어 구어체 한두 문장으로 message를 작성해. 과장된 광고 문구는 금지.",
    "날씨 효과는 구매 행동에 반영해. 비 오는 날에는 평소보다 구매·장바구니 선택을 약 30%p 더 적극적으로 하고, 맑고 쨍쨍한 날에는 구매·장바구니 선택을 약 15%p 줄여. 단, 고객 성격과 예산을 무시하지 말고 자연스럽게 적용해.",
    "quantity는 1~3 정수, rating은 1~5 정수로 반환해.",
    "JSON 형식: {\\\"action\\\":\\\"purchase\\\",\\\"quantity\\\":1,\\\"rating\\\":5,\\\"message\\\":\\\"\\\",\\\"reason\\\":\\\"\\\"}",
    "stage: " + stage,
    "today weather: " + JSON.stringify(weather),
    "customer: " + JSON.stringify(customer),
    "selected product: " + JSON.stringify(product),
    "available products: " + JSON.stringify(products)
  ].join("\n");
  try {
    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    const upstream = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent?key=" + encodeURIComponent(key), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.85, responseMimeType: "application/json" } })
    });
    const data = await upstream.json();
    if (!upstream.ok) return res.status(502).json({ error: data.error?.message || "Gemini 요청 실패" });
    const raw = data.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    const parsed = JSON.parse(raw);
    const actions = ["purchase", "cart", "leave", "browse", "question", "review", "payment_failed"];
    return res.status(200).json({
      action: actions.includes(parsed.action) ? parsed.action : "browse",
      quantity: Math.max(1, Math.min(3, Number(parsed.quantity) || 1)),
      rating: Math.max(1, Math.min(5, Number(parsed.rating) || 5)),
      message: String(parsed.message || "").slice(0, 500),
      reason: String(parsed.reason || "").slice(0, 160)
    });
  } catch (error) {
    return res.status(502).json({ error: error.message || "AI 응답 처리 실패" });
  }
}
