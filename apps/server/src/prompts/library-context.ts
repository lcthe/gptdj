import type { PromptRequest } from "./types";

export const buildLibraryPrompt = (request: PromptRequest) => {
  if (!request.libraryContext || request.libraryContext.playlists.length === 0) {
    return "";
  }

  const profileSummary = request.libraryContext.profile
    ? request.language === "zh"
      ? `当前听众：${request.libraryContext.profile.nickname || "已登录用户"}（UID ${request.libraryContext.profile.uid}）`
      : `Current listener: ${request.libraryContext.profile.nickname || "signed-in user"} (UID ${request.libraryContext.profile.uid})`
    : "";

  const queue = request.libraryContext.currentQueue || [];
  const queueSummary =
    queue.length > 0
      ? request.language === "zh"
        ? `当前播放队列：${queue
            .slice(0, 8)
            .map((item, index) => `${index + 1}. ${item.title} - ${item.artist}`)
            .join(" | ")}`
        : `Current queue: ${queue
            .slice(0, 8)
            .map((item, index) => `${index + 1}. ${item.title} - ${item.artist}`)
            .join(" | ")}`
      : request.language === "zh"
        ? "当前播放队列为空。"
        : "Current queue is empty.";

  const playbackSummary = request.libraryContext.currentPlayback
    ? request.language === "zh"
      ? `当前播放状态：${request.libraryContext.currentPlayback.isPlaying ? "正在播放" : "已暂停"}；当前歌曲：${
          request.libraryContext.currentPlayback.title || "暂无"
        } - ${request.libraryContext.currentPlayback.artist || "未知歌手"}；进度：${
          request.libraryContext.currentPlayback.currentTime || "00:00"
        } / ${request.libraryContext.currentPlayback.duration || "00:00"}`
      : `Playback status: ${request.libraryContext.currentPlayback.isPlaying ? "playing" : "paused"}; current track ${
          request.libraryContext.currentPlayback.title || "none"
        } - ${request.libraryContext.currentPlayback.artist || "unknown artist"}; progress ${
          request.libraryContext.currentPlayback.currentTime || "00:00"
        } / ${request.libraryContext.currentPlayback.duration || "00:00"}`
    : "";

  const playlistsSummary = request.libraryContext.playlists
    .map((playlist) => {
      const tracks = playlist.tracks
        .slice(0, 10)
        .map(
          (track) =>
            `${track.positionIndex !== undefined ? `${track.positionIndex + 1}. ` : ""}${track.title} - ${track.artist} [${
              track.sourceTrackId
            }]`
        )
        .join(" | ");

      return request.language === "zh"
        ? `歌单 ${playlist.title} (id=${playlist.sourcePlaylistId}, 共 ${playlist.trackCount} 首): ${tracks || "暂无曲目摘要"}`
        : `Playlist ${playlist.title} (id=${playlist.sourcePlaylistId}, ${playlist.trackCount} tracks): ${tracks || "no track summary"}`;
    })
    .join("\n");

  return request.language === "zh"
    ? `
下面是用户已经同步好的音乐库。你在涉及排歌、接歌、生成播放计划时，只能从这些已存在的歌曲里选，不要虚构歌名。
${profileSummary}
${queueSummary}
${playbackSummary}
已同步歌单与曲目摘要：
${playlistsSummary}

当用户在说场景、氛围、节奏、情绪、时间段、活动状态，或者明确让你排歌时：
- 优先考虑生成 plan
- 如果只是微调，可以 append_queue
- 如果要完整重排，可以 replace_queue
- 如果当前更适合先聊天或信息不够，可以 plan 设为 null

reply 的内容要求：
- 用自然口语回复，语感轻松一点，别太板正
- 可以稍微俏皮一点，但不要油
- 尽量分成 2 到 4 个短段落
- 可以聊歌曲背景、作者信息、风格、趣闻
- 结尾尽量自然带一句还能继续聊什么，或者你还能继续怎么帮他
- 不要在 reply 里使用 markdown 强调，不要出现 ** 这种写法，不要写标题式小节

请返回严格 JSON，不要输出 markdown，不要加代码块。格式必须是：
{"reply":"给用户的自然语言回复","plan":{"mode":"keep_queue|append_queue|replace_queue","title":"本次计划标题","reason":"为什么这么排","tracks":[{"sourcePlaylistId":"歌单id","sourceTrackId":"曲目id","title":"歌名","artist":"歌手","album":"专辑","durationMs":0,"positionIndex":0}]}}

规则：
- keep_queue: 保留当前队列不变，tracks 可以为空
- append_queue: 把新歌追加到当前队列后面，tracks 至少 1 首
- replace_queue: 直接替换当前队列，tracks 至少 1 首

如果暂时不该改队列，就返回：
{"reply":"给用户的自然语言回复","plan":null}
`
    : `
You may use the synced music library below to recommend and plan playback. Only pick tracks that exist in the library. Do not invent songs.
${profileSummary}
${queueSummary}
${playbackSummary}
Synced playlists and track summary:
${playlistsSummary}

When the listener describes a scene, mood, setting, time of day, activity, or desired energy curve, you should usually consider making a playback plan from the synced library.

Reply requirements:
- Keep the tone warm, colloquial, lightly playful, and human.
- Prefer 2 to 4 short paragraphs instead of one big block.
- You may discuss song background, artist details, style, production notes, and light pop-culture context when asked.
- End naturally by hinting at 1 or 2 useful things the listener can ask next or let you do next.
- Do not use markdown emphasis such as **bold**, bullet formatting for the reply itself, or headings.

Return strict JSON only. No markdown, no code fences. The format must be:
{"reply":"natural language reply for the listener","plan":{"mode":"keep_queue|append_queue|replace_queue","title":"plan title","reason":"why this queue works","tracks":[{"sourcePlaylistId":"playlist id","sourceTrackId":"track id","title":"track title","artist":"artist","album":"album","durationMs":0,"positionIndex":0}]}}

Rules:
- keep_queue: keep the current queue unchanged, tracks may be empty
- append_queue: append tracks to the current queue, tracks must contain at least 1 item
- replace_queue: replace the current queue entirely, tracks must contain at least 1 item

If you should not change the queue yet, return:
{"reply":"natural language reply for the listener","plan":null}
`;
};
