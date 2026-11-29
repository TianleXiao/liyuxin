// Cloudflare Pages Function — POST /api/save
// 把编辑结果写回仓库的 content.json，触发 Pages 重新部署。
// 需要的环境变量：GH_TOKEN（有 repo 权限的 PAT）、EDIT_KEY（编辑口令）

const OWNER = 'TianleXiao';
const REPO = 'liyuxin';
const FILE = 'content.json';
const BRANCH = 'main';

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
  });

function toBase64(str) {
  const bytes = new TextEncoder().encode(str);
  const chunk = 0x8000;
  let bin = '';
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

export async function onRequestPost({ request, env }) {
  if (!env.GH_TOKEN || !env.EDIT_KEY) {
    return json({ ok: false, error: '服务未配置完成' }, 500);
  }

  let payload;
  try {
    payload = await request.json();
  } catch (e) {
    return json({ ok: false, error: '请求体不是合法 JSON' }, 400);
  }

  const { key, content } = payload || {};
  if (!key || key !== env.EDIT_KEY) {
    return json({ ok: false, error: '口令不对' }, 401);
  }
  if (!content || typeof content !== 'object' || !content.name) {
    return json({ ok: false, error: '内容结构不对' }, 400);
  }

  const body = JSON.stringify(content, null, 2);
  if (body.length > 4_000_000) {
    return json({ ok: false, error: '内容太大，删掉几张照片再试' }, 413);
  }

  const api = `https://api.github.com/repos/${OWNER}/${REPO}/contents/${FILE}`;
  const headers = {
    Authorization: `Bearer ${env.GH_TOKEN}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'liyuxin-pages',
    'Content-Type': 'application/json'
  };

  let sha;
  const head = await fetch(`${api}?ref=${BRANCH}`, { headers });
  if (head.ok) {
    const meta = await head.json();
    sha = meta.sha;
  } else if (head.status !== 404) {
    return json({ ok: false, error: '读取仓库失败 ' + head.status }, 502);
  }

  const put = await fetch(api, {
    method: 'PUT',
    headers,
    body: JSON.stringify({
      message: 'content: 更新页面内容',
      content: toBase64(body),
      branch: BRANCH,
      ...(sha ? { sha } : {})
    })
  });

  if (!put.ok) {
    const detail = await put.text();
    return json({ ok: false, error: 'GitHub ' + put.status + ' ' + detail.slice(0, 200) }, 502);
  }

  const out = await put.json();
  return json({ ok: true, commit: out.commit && out.commit.sha });
}
