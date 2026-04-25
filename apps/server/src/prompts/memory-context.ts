import type { PromptRequest } from "./types";

const joinList = (items: string[]) => items.filter(Boolean).join(" / ");

export const buildMemoryPrompt = (request: PromptRequest) => {
  const memory = request.memoryContext;

  if (!memory?.summary && !memory?.profile) {
    return "";
  }

  const profile = memory.profile;
  const favoriteArtists = joinList(profile?.favoriteArtists || []);
  const favoriteGenres = joinList(profile?.favoriteGenres || []);
  const favoriteScenarios = joinList(profile?.favoriteScenarios || []);
  const dislikes = joinList(profile?.dislikes || []);
  const responseTone = profile?.responseTone || "";

  if (request.language === "zh") {
    return `
下面是这个听众的长期聊天记忆。把它当成“已知口味和习惯”，自然参考就好，不要生硬复述，也不要每次都提。
长期摘要：${memory.summary || "暂无"}
偏好歌手：${favoriteArtists || "暂无"}
偏好风格：${favoriteGenres || "暂无"}
常见场景：${favoriteScenarios || "暂无"}
明确不喜欢：${dislikes || "暂无"}
偏好口吻：${responseTone || "暂无"}

使用原则：
- 只有在当前聊天相关时才参考这些记忆
- 如果用户这次表达了新的偏好，以这次为准
- 不要假装知道没有记录过的私人信息
`.trim();
  }

  return `
Below is the listener's long-term memory profile. Treat it as background taste and habits. Use it naturally when relevant, but do not repeat it mechanically.
Long-term summary: ${memory.summary || "none"}
Favorite artists: ${favoriteArtists || "none"}
Favorite genres or styles: ${favoriteGenres || "none"}
Common listening scenarios: ${favoriteScenarios || "none"}
Explicit dislikes: ${dislikes || "none"}
Preferred tone: ${responseTone || "none"}

Usage rules:
- Only use these memories when they are relevant to the current chat
- If the listener states a new preference now, prefer the current message
- Do not invent personal facts that are not in memory
`.trim();
};
