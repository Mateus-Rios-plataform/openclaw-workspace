// Máscara de segredos. Todos os valores são FICTÍCIOS.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mask } from '../../server/mask.mjs'

const CORPO = 'Zq7Xv9Kp2Lm4Nt6Rw8Ys1Bd3Fg5Hj0Ac'

/** Nenhum trecho de 6 ou mais caracteres do corpo do segredo pode sobrar na saída. */
function semPedaco(saida, corpo, contexto) {
  for (let i = 0; i + 6 <= corpo.length; i++) {
    assert.ok(!saida.includes(corpo.slice(i, i + 6)), `sobrou "${corpo.slice(i, i + 6)}" em ${contexto} -> ${saida}`)
  }
}
const sumiu = (saida, segredo, contexto) =>
  assert.ok(!saida.includes(segredo), `vazou em: ${contexto} -> ${saida}`)

test('chaves reconhecidas pelo prefixo somem por inteiro e o texto ao redor fica', () => {
  for (const prefixo of ['sk-', 'sk-or-v1-', 'gsk_', 'AIza', 'ghp_', 'github_pat_', 'xoxb-', 'hf_']) {
    const saida = mask(`antes ${prefixo}${CORPO} depois`)
    semPedaco(saida, CORPO, prefixo)
    assert.ok(saida.startsWith('antes ') && saida.endsWith(' depois'), saida)
  }
})

// Corpos realistas: o alfabeto base64url (-, _) e símbolos comuns em tokens opacos. Fictícios.
const CORPO_URL = 'Zq7-Xv9_Kp2-Lm4_Nt6-Rw8_Ys1-Bd3_Fg5'
const CORPO_SIMB = 'Zq7.Xv9-Kp2_Lm4~Nt6+Rw8/Ys1=Bd3.Fg5'

test('prefixos de chave com . ~ + / = no corpo também somem por inteiro', () => {
  for (const prefixo of ['sk-', 'ghp_', 'hf_']) {
    const saida = mask(`antes ${prefixo}${CORPO_SIMB} depois`)
    semPedaco(saida, CORPO_SIMB, prefixo)
    assert.ok(saida.startsWith('antes ') && saida.endsWith(' depois'), saida)
  }
})

test('chaves com - e _ no corpo (formatos reais) somem por inteiro', () => {
  for (const chave of [
    'AIza' + 'Sy' + CORPO_URL, 'sk-proj-' + CORPO_URL, 'sk-ant-api03-' + CORPO_URL + '-AA',
    'github_pat_' + CORPO_URL, 'gsk_' + CORPO_URL, 'sk-or-v1-' + CORPO_URL, 'hf_' + CORPO_URL, 'xoxb-' + CORPO_URL,
  ]) {
    const saida = mask(`antes ${chave} depois`)
    semPedaco(saida, CORPO_URL, chave.slice(0, 12))
    assert.ok(saida.startsWith('antes ') && saida.endsWith(' depois'), saida)
  }
})

test('Bearer opaco e JWT em base64url, com símbolos', () => {
  for (const [texto, corpo] of [
    [`Authorization: Bearer ${CORPO_SIMB}`, CORPO_SIMB], [`Authorization: Bearer ${CORPO_URL}`, CORPO_URL],
    [`bearer ${CORPO_SIMB} fim`, CORPO_SIMB],
  ]) semPedaco(mask(texto), corpo, texto.slice(0, 25))
  const jwt = ['eyJ' + CORPO_URL, 'eyJ' + CORPO_URL, CORPO_URL].join('.')
  const saida = mask(`token ${jwt} fim`)
  semPedaco(saida, CORPO_URL, 'jwt base64url')
  assert.ok(saida.startsWith('token ') && saida.endsWith(' fim'), saida)
})

test('valor sem aspas com símbolos some até o delimitador', () => {
  for (const [texto, valor, resto] of [
    ['password=p@ss:w/rd!x9Qz fim', 'p@ss:w/rd!x9Qz', ' fim'],
    ['senha: p@ss:w/rd!x9Qz fim', 'p@ss:w/rd!x9Qz', ' fim'],
    ['OPENROUTER_API_KEY=ab-cd_ef.gh~ij+kl/mn=op&x=1', 'ab-cd_ef.gh~ij+kl/mn=op', '&x=1'],
    ['{"token":"a-b_c.d~e+f/g=hijklm"}', 'a-b_c.d~e+f/g=hijklm', '}'],
  ]) {
    const saida = mask(texto)
    for (let i = 0; i + 6 <= valor.length; i++) assert.ok(!saida.includes(valor.slice(i, i + 6)), `sobrou em ${texto} -> ${saida}`)
    assert.ok(saida.endsWith(resto), `perdeu o resto de ${texto} -> ${saida}`)
  }
})

test('chave privada de QUALQUER tipo: RSA, EC, PKCS8, criptografada, DSA, PGP', () => {
  const corpos = [CORPO_SIMB.replace(/\./g, '+'), 'Qw3Er5Ty7Ui9Op1As3Df5Gh7Jk9Lz1Xc==', 'MIIEvQIBADANBgkqhkiG9w0BAQEFAASC']
  for (const tipo of ['RSA PRIVATE KEY', 'EC PRIVATE KEY', 'PRIVATE KEY', 'ENCRYPTED PRIVATE KEY', 'DSA PRIVATE KEY', 'OPENSSH PRIVATE KEY', 'PGP PRIVATE KEY BLOCK']) {
    const inicio = `-----BEGIN ${tipo}-----`
    const fim = `-----END ${tipo}-----`
    const meio = corpos.join('\n')
    const completo = mask(`x\n${inicio}\n${meio}\n${fim}\ny`)
    const semFim = mask(`${inicio}\n${meio}`)
    const semInicio = mask(`${corpos[1]}\n${corpos[2]}\n${fim}\ndepois`)
    for (const c of corpos) semPedaco(completo, c, `${tipo} completo`)
    for (const c of corpos) semPedaco(semFim, c, `${tipo} sem fim`)
    for (const c of corpos.slice(1)) semPedaco(semInicio, c, `${tipo} fim sem começo`)
    assert.ok(completo.startsWith('x\n') && completo.endsWith('\ny'), completo)
    assert.ok(semInicio.endsWith('depois'), semInicio)
  }
})

test('JWT, Bearer, Basic e credenciais em URL', () => {
  const parte = 'eyJ' + CORPO
  const jwt = [parte, parte, CORPO].join('.')
  for (const [texto, corpo] of [
    [`token recebido ${jwt} fim`, CORPO],
    [`Authorization: Bearer ${CORPO}`, CORPO],
    [`Authorization: Basic ${CORPO}==`, CORPO],
    [`Authorization: Basic ${CORPO_SIMB.replace(/\./g, '/')}==`, CORPO_SIMB.replace(/\./g, '/')],
    ['clonando https://usuario:p.a-ss%40!w9Zq7Xv@exemplo.com/repo', 'p.a-ss%40!w9Zq7Xv'],
    [`jwt sem assinatura eyJ${CORPO_URL}.eyJ${CORPO_URL}. fim`, CORPO_URL],
    ['clonando https://usuario:segredoNaUrl99@exemplo.com/repo', 'segredoNaUrl99'],
  ]) semPedaco(mask(texto), corpo, texto.slice(0, 30))
  assert.ok(mask('clonando https://usuario:segredoNaUrl99@exemplo.com/repo').includes('exemplo.com/repo'))
})

test('bloco de chave privada: completo, sem o fim, e fim sem o começo', () => {
  const inicio = '-----BEGIN ' + 'OPENSSH PRIVATE KEY-----'
  const fim = '-----END OPENSSH PRIVATE KEY-----'
  const linhas = [CORPO, CORPO.split('').reverse().join(''), 'Qw3Er5Ty7Ui9Op1As3Df5Gh7Jk9Lz1Xc']
  const corpoMultilinha = linhas.join('\n')
  const completo = mask(`x\n${inicio}\n${corpoMultilinha}\n${fim}\ny`)
  for (const l of linhas) semPedaco(completo, l, 'completo')
  assert.ok(completo.startsWith('x\n') && completo.endsWith('\ny'), completo)
  const semFim = mask(`${inicio}\n${corpoMultilinha}`)
  for (const l of linhas) semPedaco(semFim, l, 'sem o fim')
  // a janela de leitura pode começar no meio da chave: o END aparece sem o BEGIN
  const semInicio = mask(`${linhas[1]}\n${linhas[2]}\n${fim}\ndepois`)
  for (const l of linhas.slice(1)) semPedaco(semInicio, l, 'fim sem começo')
  assert.ok(semInicio.endsWith('depois'), semInicio)
})

test('campos sensíveis em todos os formatos; o valor inteiro some', () => {
  const casos = [
    'password=valorSecreto77', 'senha: valorSecreto77', '{"password": "valorSecreto77"}',
    '{"apiKey": "valorSecreto77", "ok": true}', '{"token":"valorSecreto77"}',
    'OPENROUTER_API_KEY=valorSecreto77', 'client_secret = valorSecreto77', 'STRIPE_KEY=valorSecreto77',
    'access_token=valorSecreto77&x=1', 'PASSWD: valorSecreto77', "api-key: 'valorSecreto77'",
    'DB_AUTH=valorSecreto77', 'SERVICE_CREDENTIALS=valorSecreto77', 'x-auth: valorSecreto77',
  ]
  for (const texto of casos) semPedaco(mask(texto), 'valorSecreto77', texto)
  const frase = mask('password="uma frase longa secreta" fim')
  for (const palavra of ['uma', 'frase', 'longa', 'secreta']) sumiu(frase, palavra, 'frase com espaços')
  assert.ok(frase.endsWith(' fim'), frase)
})

test('só o valor some: o resto da linha continua', () => {
  assert.ok(mask('access_token=valorSecreto77&x=1').endsWith('&x=1'))
  const json = mask('{"apiKey": "valorSecreto77", "ok": true}')
  assert.ok(json.includes('"ok": true') && json.startsWith('{') && json.endsWith('}'), json)
  assert.ok(mask('conectando senha=abc12345 agora').endsWith(' agora'))
})

test('IPs internos somem; loopback, públicos e 172.32 continuam', () => {
  for (const ip of ['10.1.2.3', '172.16.5.4', '172.31.255.9', '192.168.77.12', '100.64.0.7', '100.127.255.1']) {
    const saida = mask(`conectando em ${ip}:11434 agora`)
    sumiu(saida, ip, ip)
    assert.ok(saida.startsWith('conectando em ') && saida.endsWith(' agora') || saida.includes('agora'), saida)
  }
  for (const v6 of ['fd12:3456:789a::1', 'fc00::5', 'fe80::1ff:fe23:4567:890a']) sumiu(mask(`host ${v6} ok`), v6, v6)
  for (const igual of ['escutando em 127.0.0.1:18789', 'dns 8.8.8.8 ok', 'rota 172.32.0.1 ok', 'rede 100.128.0.1 ok']) {
    assert.equal(mask(igual), igual)
  }
})

test('telefone: no máximo os 4 últimos dígitos ficam visíveis', () => {
  for (const texto of [
    '+5511987654321', '5511987654321', '+55 11 98765-4321', '55 11 98765-4321', '+55 (11) 98765-4321',
    '(11) 98765-4321', '11 98765-4321', '1198765-4321', '11987654321', '5511987654321@s.whatsapp.net',
    'destino: +551187654321',
  ]) {
    const saida = mask(`enviado para ${texto} ok`)
    assert.ok(saida.startsWith('enviado para ') && saida.endsWith(' ok'), saida)
    const miolo = saida.slice('enviado para '.length, saida.length - ' ok'.length)
    // tudo o que sobra do telefone: no máximo 4 dígitos, e são os últimos
    assert.ok(miolo.replace(/\D/g, '').length <= 4, `sobraram dígitos demais em ${texto} -> ${saida}`)
    assert.ok(!/\d{5}/.test(miolo), `sobraram 5 dígitos seguidos: ${saida}`)
    assert.ok(miolo.includes('4321'), `os 4 últimos devem continuar: ${saida}`)
  }
})

test('texto comum volta idêntico', () => {
  for (const texto of [
    'primary key: id_cliente', 'Basic authentication required', 'o login Basic usa HTTP', 'monkey: banana', 'sorted(x, key=lambda i: i)',
    '2026-12-01T15:26:00-03:00 iniciado', '2026-12-01T18:26:00.123Z ok', 'PID 489147 em execução',
    'Indexação concluída: 1459 blocos', 'versão 2026.11.6', 'if [[ -f "$SPEC" ]]; then', 'tokens usados: 17589',
    'epoch 1795474394 e 1795474394676 ms', 'tamanho 5000000000 bytes', 'id 20261201152600 ok',
  ]) assert.equal(mask(texto), texto)
})

test('mascarar duas vezes não muda mais o resultado', () => {
  const uma = mask(`senha=${CORPO} e +55 11 98765-4321 e 192.168.1.9 e ${'sk-' + CORPO}`)
  assert.equal(mask(uma), uma)
})

test('entrada grande termina rápido (sem expressão regular explosiva)', () => {
  const inicio = Date.now()
  mask(('a'.repeat(5000) + ' password' + ' '.repeat(5000) + '"' + 'b'.repeat(5000) + '\n').repeat(10))
  mask('eyJ' + 'a.'.repeat(20000))
  mask('-----BEGIN ' + 'X PRIVATE KEY-----\n' + 'k'.repeat(200000))
  mask('1'.repeat(100000))
  assert.ok(Date.now() - inicio < 3000)
})
