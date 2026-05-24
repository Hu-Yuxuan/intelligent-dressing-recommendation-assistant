/**
 * 模型返回的脏 JSON 文本 → 类型化对象。
 *
 * 模型常见的"脏"包括：
 *  - markdown 围栏 ```json\n...\n```
 *  - 在 JSON 前后加自然语言说明
 *  - 输出超出最外层 {} 或 [] 之外的字符
 *
 * 此函数只做"提取最外层 JSON 片段并 parse"，不修复 JSON 内部错误。
 */
export function extractJSON<T = unknown>(raw: string): T {
  let s = raw.trim();
  // 去掉 markdown 围栏
  if (s.startsWith("```")) {
    s = s.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  }
  const start = s.search(/[{[]/);
  if (start === -1) {
    throw new Error(`无法解析 JSON（找不到起始 { 或 [）：${raw.slice(0, 200)}`);
  }
  const end = Math.max(s.lastIndexOf("}"), s.lastIndexOf("]"));
  if (end === -1) {
    throw new Error(`无法解析 JSON（找不到结束 } 或 ]）：${raw.slice(0, 200)}`);
  }
  const fragment = s.slice(start, end + 1);
  try {
    return JSON.parse(fragment) as T;
  } catch (e) {
    throw new Error(`JSON 解析失败：${(e as Error).message}\n片段: ${fragment.slice(0, 300)}`);
  }
}
