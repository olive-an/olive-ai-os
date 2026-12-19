/**
 * おりーぶ庵 AI-OS 権限確認用 GAS（本部事務・管理者の合言葉をサーバーで確かめる）
 *
 * ■ 合言葉とキーは、このファイルに書きません。
 *   Apps Script の「プロジェクトの設定」→「スクリプト プロパティ」に入れます。
 *     AIOS_HONBU_PASS  … 本部事務の合言葉
 *     AIOS_ADMIN_PASS  … 管理者の合言葉
 *     AIOS_SECRET      … 許可証の署名に使う長いでたらめな文字列（30文字以上）
 *
 * ■ 公開のしかた：デプロイ →「新しいデプロイ」→ 種類「ウェブアプリ」
 *     実行するユーザー：自分　／　アクセスできるユーザー：全員
 *   表示された URL（…/exec）を、ai-os-next.html の AIOS_AUTH_URL に入れます（URLは秘密ではありません）。
 *
 * ■ できること
 *   action=login … 合言葉が合えば、署名つきの許可証 {role, exp, sig} を返す（期限8時間）
 *   action=check … 許可証が本物で期限内かを確かめる（ほかのGASからも同じ方法で確かめられます）
 *   同じ権限で10分間に5回まちがえると、10分間ロックします。
 */
var ROLES = { '本部事務': 'AIOS_HONBU_PASS', '管理者': 'AIOS_ADMIN_PASS' };
var TTL_MS = 8 * 60 * 60 * 1000;

function doGet() { return out_({ ok: false, error: 'AI-OSから使います' }); }

function doPost(e) {
  try {
    var q = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (q.action === 'login') return out_(login_(q));
    if (q.action === 'check') return out_(check_(q));
    return out_({ ok: false, error: '不明な操作です' });
  } catch (err) {
    return out_({ ok: false, error: 'エラーが起きました' });
  }
}

function login_(q) {
  var role = String(q.role || ''), key = ROLES[role];
  if (!key) return { ok: false, error: '権限がちがいます' };
  var props = PropertiesService.getScriptProperties();
  var pass = props.getProperty(key), secret = props.getProperty('AIOS_SECRET');
  if (!pass || !secret || secret.length < 30) return { ok: false, error: 'サーバーの設定がまだです' };
  var cache = CacheService.getScriptCache(), fk = 'fail:' + role;
  var fails = Number(cache.get(fk) || 0);
  if (fails >= 5) return { ok: false, code: 'LOCK', error: 'しばらく待ってください' };
  if (!same_(String(q.pass || ''), pass)) {
    cache.put(fk, String(fails + 1), 600);
    Utilities.sleep(800);
    return { ok: false, code: 'NG', error: '合言葉がちがいます' };
  }
  cache.remove(fk);
  var exp = Date.now() + TTL_MS, device = String(q.device || '').slice(0, 64);
  return { ok: true, role: role, exp: exp, sig: sign_(role + '|' + exp + '|' + device, secret) };
}

function check_(q) {
  var secret = PropertiesService.getScriptProperties().getProperty('AIOS_SECRET');
  if (!secret) return { ok: false };
  var role = String(q.role || ''), exp = Number(q.exp || 0), device = String(q.device || '').slice(0, 64);
  if (!ROLES[role] || exp < Date.now()) return { ok: false };
  return { ok: same_(String(q.sig || ''), sign_(role + '|' + exp + '|' + device, secret)), role: role, exp: exp };
}

function sign_(text, secret) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(text, secret));
}
/* 文字列を、長さに関係なく同じ時間で比べる */
function same_(a, b) {
  var x = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, a);
  var y = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, b);
  var d = 0;
  for (var i = 0; i < x.length; i++) d |= (x[i] ^ y[i]);
  return d === 0;
}
function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
