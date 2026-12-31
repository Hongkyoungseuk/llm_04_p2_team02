// AI 추천 주소 /api/review. 서버 코드는 박홍 님 앱의 것(app/server)을 그대로 쓴다. 여기에 복사해 두지 않는다.
// 키는 채팅과 같은 GEMINI_API_KEY를 쓴다.
import { handle } from '../app/server/src/handle.js';

export default { fetch: (request) => handle(request) };
