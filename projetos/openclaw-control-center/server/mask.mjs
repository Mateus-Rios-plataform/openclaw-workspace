// Máscara de segredos. Módulo puro: não importa nada e não toca em arquivos, processos nem rede.
// Todas as expressões usam classes limitadas ou âncoras de início de palavra para evitar backtracking explosivo.

const MARK = '[REDACTED]'

// Corpo de chaves e tokens: alfabeto base64url e símbolos comuns.
const KEY_BODY = String.raw`[A-Za-z0-9_\-.~+/=]`

const BEGIN_KEY = /-----BEGIN [A-Z0-9 ]{0,40}PRIVATE KEY(?: BLOCK)?-----/g
const END_KEY = /-----END [A-Z0-9 ]{0,40}PRIVATE KEY(?: BLOCK)?-----/g

// `://usuario:senha@`, `://:senha@` (usuário vazio) e `://TOKEN@` (só usuário). `a@b` fora do trecho de autoridade não conta.
const URL_CREDENTIALS = /(:\/\/)(?:[^\s/:@]+(?::[^\s/]+)?|:[^\s/]+)@/g
const JWT = /(?<![A-Za-z0-9_-])eyJ[\w-]{4,}\.[\w-]{4,}(?:\.[\w-]*)?/g
const PREFIXED = new RegExp(
  String.raw`(?<![A-Za-z0-9])(?:sk-|sk_live_|sk_test_|rk_live_|whsec_|gsk_|AIza|gh[opsur]_|github_pat_|glpat-|xox[abeprs]-|xapp-|hf_)${KEY_BODY}{8,}`, 'g')
const AWS_KEY = /(?<![A-Za-z0-9])A[KS]IA[0-9A-Z]{16}(?![A-Za-z0-9])/g
const NPM_TOKEN = /(?<![A-Za-z0-9])npm_[A-Za-z0-9]{20,}/g
const TELEGRAM_TOKEN = /(?<![A-Za-z0-9])\d{8,10}:AA[A-Za-z0-9_-]{20,}/g
const BEARER = new RegExp(String.raw`(?<![A-Za-z0-9])bearer[ \t]+(${KEY_BODY}{8,})`, 'gi')
const BASIC = new RegExp(String.raw`(?<![A-Za-z0-9])basic[ \t]+(${KEY_BODY}{8,})`, 'gi')

// Nomes de campo cujo valor é segredo (sufixo do nome, sem diferenciar maiúsculas).
const NAME_WORDS = 'password|passwd|passphrase|senha|secret|token|api_key|apikey|api-key|auth|credentials?'
  + '|(?:secret|private|access|session)[_.-]?key'
const SENSITIVE_NAME = new RegExp(`(?:${NAME_WORDS})$|(?:^|[_.-])(?:pass|pwd)$|_key$`, 'i')

// O valor pode vir entre aspas, entre aspas escapadas (JSON dentro de string) ou sem aspas.
const FIELD_SEP = String.raw`((?:\\?["'])?[ \t]*[:=][ \t]*)`
const FIELD_VALUE = String.raw`(\\"(?:(?!\\")[^\n])*(?:\\")?|"(?:[^"\\\n]|\\.)*"?|'[^'\n]*'?|[^\s"&}]+)`
const FIELD = new RegExp(
  String.raw`(?<![A-Za-z0-9_.-])([A-Za-z0-9_.-]*(?:${NAME_WORDS}))` + FIELD_SEP + FIELD_VALUE, 'gi')
// `pass` e `pwd` só valem como palavra inteira (ou depois de separador): `compass` não é senha.
const PASS_FIELD = new RegExp(
  String.raw`(?<![A-Za-z0-9_.-])((?:[A-Za-z0-9_.-]*[_.-])?(?:pass|pwd))` + FIELD_SEP + FIELD_VALUE, 'gi')
const ENV_KEY = new RegExp(
  String.raw`(?<![A-Za-z0-9_.-])([A-Z0-9_]*_KEY|[a-z0-9_]*_key)` + FIELD_SEP + FIELD_VALUE, 'g')
// Cookie e Authorization: o valor some em qualquer forma (JSON, escapado, entre aspas ou sem aspas).
const AUTH_COOKIE = new RegExp(
  String.raw`(?<![A-Za-z0-9_.-])((?:set-)?cookie|authorization)` + FIELD_SEP
  + String.raw`(\\"(?:(?!\\")[^\n])*(?:\\")?|"(?:[^"\\\n]|\\.)*"?|'[^'\n]*'?|[^\r\n"'}\\]+)`, 'gi')
// Comando mysql/mariadb: `-pSENHA` (colado) é a senha; `-p` sozinho (pergunta) não.
const DB_COMMAND = /(?<![A-Za-z0-9_.-])(?:mysql|mysqldump|mysqladmin|mysqlimport|mysqlpump|mariadb|mariadb-dump)(?![A-Za-z0-9_.-])[^\r\n|;&]*/gi
const FLAG = new RegExp(
  String.raw`(?<![A-Za-z0-9_-])(--(?:[A-Za-z0-9-]*(?:token|password|passwd|passphrase|senha|secret|api-key|apikey|credentials?|auth`
  + String.raw`|(?:secret|access|private|session)-key)`
  + String.raw`|(?:[A-Za-z0-9-]*-)?(?:pass|pwd)))([ \t]+)(?!-)` + FIELD_VALUE, 'gi')

const IPV4 = new RegExp(String.raw`(?<![\d.])(?:`
  + String.raw`10\.\d{1,3}\.\d{1,3}\.\d{1,3}`
  + String.raw`|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}`
  + String.raw`|192\.168\.\d{1,3}\.\d{1,3}`
  + String.raw`|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d{1,3}\.\d{1,3}`
  + String.raw`)(?!\d)`, 'g')
const IPV6 = /(?<![0-9a-f:.])(?:f[cd][0-9a-f]{2}|fe[89ab][0-9a-f])(?::[0-9a-f]{0,4}){2,7}/gi

// Telefones brasileiros; só os 4 últimos dígitos sobram. Entre os blocos vale `-`, `.` ou espaço.
const SEP = '[ .-]?'
const PHONES = [
  new RegExp(String.raw`(?<!\d)\+?55${SEP}\(?[1-9]\d\)?${SEP}9?${SEP}\d{4}${SEP}\d{4}(?!\d)`, 'g'),
  new RegExp(String.raw`(?<!\d)\([1-9]\d\)${SEP}9?${SEP}\d{4}${SEP}\d{4}(?!\d)`, 'g'),
  new RegExp(String.raw`(?<!\d)[1-9]\d[ .-]9${SEP}\d{4}${SEP}\d{4}(?!\d)`, 'g'),
  /(?<!\d)[1-9]\d9\d{4}-\d{4}(?!\d)/g,
  /(?<!\d)[1-9][1-9]9\d{8}(?!\d)/g,
]

export const REDACTED = MARK

/** `true` se o NOME de um campo indica que o valor é segredo (`password`, `api_key`, `DB_PASS`…). */
export function isSensitiveName(name) {
  return typeof name === 'string' && SENSITIVE_NAME.test(name)
}

// Uma única passada: cada busca recomeça de onde a anterior parou, então o custo é linear.
function maskPrivateKeys(text) {
  const next = (regex, from) => {
    regex.lastIndex = from
    const m = regex.exec(text)
    return m && { start: m.index, end: m.index + m[0].length }
  }
  let out = ''
  let pos = 0
  let begin = next(BEGIN_KEY, 0)
  let end = next(END_KEY, 0)
  while (begin || end) {
    if (end && (!begin || end.start < begin.start)) {
      // END sem BEGIN: a janela de leitura pode ter começado no meio da chave; apaga tudo desde o início
      out = MARK
      pos = end.end
      end = next(END_KEY, pos)
      if (begin && begin.start < pos) begin = next(BEGIN_KEY, pos)
      continue
    }
    out += text.slice(pos, begin.start) + MARK
    const close = next(END_KEY, begin.end)
    pos = close ? close.end : text.length
    begin = next(BEGIN_KEY, pos)
    end = close ? next(END_KEY, pos) : null
  }
  return out + text.slice(pos)
}

const looksLikeCredential = (token) => (token.length >= 8 && /[\d+/=]/.test(token))
  // base64 só de letras: maiúscula fora da 1ª posição + minúscula ("Authentication" tem só a inicial)
  || (token.length >= 12 && /[a-z]/.test(token) && /.[A-Z]/.test(token))

function maskField(match, key, sep, value) {
  if (value.startsWith('\\"')) return `${key}${sep}\\"${MARK}\\"`
  if (value[0] === '"') return `${key}${sep}"${MARK}"`
  if (value[0] === "'") return `${key}${sep}'${MARK}'`
  return `${key}${sep}${MARK}`
}

// Esquemas que vêm antes da credencial em `Authorization: <esquema> <valor>`. Bearer e Basic têm regra própria.
const AUTH_SCHEME = /^(?:token|apikey|api-key|digest|negotiate)$/i
const OWN_RULE_SCHEME = /^(?:bearer|basic)$/i

function maskAuthCookie(match, name, sep, value) {
  if (/^\\?["']/.test(value)) return maskField(match, name, sep, value)
  if (/^cookie$|^set-cookie$/i.test(name)) return `${name}${sep}${MARK}`
  const first = /^\S+/.exec(value)
  if (!first || OWN_RULE_SCHEME.test(first[0]) || first[0].startsWith(MARK)) return match
  const second = AUTH_SCHEME.test(first[0]) ? /^[ \t]+\S+/.exec(value.slice(first[0].length)) : null
  const used = first[0].length + (second ? second[0].length : 0)
  const kept = second ? `${first[0]}${second[0].slice(0, second[0].length - second[0].trimStart().length)}` : ''
  return `${name}${sep}${kept}${MARK}${value.slice(used)}`
}

function maskDbPassword(match) {
  return match.replace(/(^|[ \t])-p(?=\S)\S+/g, `$1-p${MARK}`)
}

function maskPhone(match) {
  return `[phone ***${match.replace(/\D/g, '').slice(-4)}]`
}

export function mask(text) {
  if (typeof text !== 'string' || text === '') return text
  let s = maskPrivateKeys(text)
  s = s.replace(URL_CREDENTIALS, `$1${MARK}@`)
  s = s.replace(JWT, MARK)
  for (const pattern of [PREFIXED, AWS_KEY, NPM_TOKEN, TELEGRAM_TOKEN]) s = s.replace(pattern, MARK)
  s = s.replace(BEARER, (m, token) => m.slice(0, m.length - token.length) + MARK)
  s = s.replace(BASIC, (m, token) => (looksLikeCredential(token) ? m.slice(0, m.length - token.length) + MARK : m))
  s = s.replace(AUTH_COOKIE, maskAuthCookie).replace(DB_COMMAND, maskDbPassword)
  s = s.replace(FIELD, maskField).replace(PASS_FIELD, maskField).replace(ENV_KEY, maskField).replace(FLAG, maskField)
  s = s.replace(IPV4, MARK).replace(IPV6, MARK)
  for (const phone of PHONES) s = s.replace(phone, maskPhone)
  return s
}
