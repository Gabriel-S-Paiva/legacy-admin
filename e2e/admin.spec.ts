import { expect, test, type Page } from '@playwright/test';

// Development accounts of the local stack (legacy-back-end/deploy/compose.yml and its demo seed).
const ADMIN = {
  email: process.env.E2E_EMAIL ?? 'admin@legacy.test',
  password: process.env.E2E_PASSWORD ?? 'admin_dev_123',
};
const PERSON = { email: 'ana.silva@demo.legacy.test', password: 'demo12345' };
const tag = `e2e ${Date.now()}`;

async function signIn(page: Page, who = ADMIN) {
  await page.goto('/');
  await page.getByLabel('Email').fill(who.email);
  await page.getByLabel('Palavra-passe').fill(who.password);
  await page.getByRole('button', { name: 'Entrar' }).click();
}

// One page and one session for the whole file: the session lives in the page's memory, and the API
// limits sign-ins, as it should. The sign-in test runs last because it ends that session.
test.describe.configure({ mode: 'serial' });
let page: Page;
test.beforeAll(async ({ browser }) => {
  page = await browser.newPage();
  await signIn(page);
  await expect(page.getByRole('heading', { name: 'Visão geral' })).toBeVisible();
});
test.afterAll(() => page.close());

test('shows the totals, the charts and the metrics', async () => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await expect(page.getByText('pessoas com conta')).toBeVisible();
  await expect(page.getByText('Ações validadas por semana')).toBeVisible();
  await page.getByRole('button', { name: 'Este ano' }).click();
  await expect(page.getByText('das cartas abertas', { exact: true })).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('creates, edits, retires and restores an activity', async () => {
  await page.getByRole('link', { name: 'Atividades', exact: true }).click();
  await page.getByRole('button', { name: 'Nova atividade' }).click();
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('Escreve um título.')).toBeVisible();
  await page.getByLabel('Título').fill(`${tag} atividade`);
  await page.getByLabel('Descrição').fill('Criada por um teste.');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByLabel('Procurar atividades').fill(tag);
  await page.getByRole('button', { name: `Editar ${tag} atividade` }).click();
  await page.getByLabel('Minutos').fill('25');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('cell', { name: '25 min' })).toBeVisible();
  await page.getByRole('button', { name: `Frases das cartas de ${tag} atividade` }).click();
  await page.getByLabel('Quando foi feita').fill('Fizeste a diferença.');
  await page.getByRole('button', { name: 'Guardar frase' }).first().click();
  await expect(page.getByRole('button', { name: 'Guardar frase' }).first()).toBeDisabled();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: `Retirar ${tag} atividade` }).click();
  await expect(page.getByText('Nenhuma atividade com estes filtros.')).toBeVisible();
  await page.getByLabel('Mostrar retiradas').check();
  await expect(page.getByText('Retirada', { exact: true })).toBeVisible();
});

test('creates an event, gives its presence code and cancels it', async ({ request }) => {
  await page.getByRole('link', { name: 'Eventos', exact: true }).click();
  await page.getByRole('button', { name: 'Novo evento' }).click();
  const title = `${tag} limpeza`;
  await page.getByLabel('Título').fill(title);
  await page.getByLabel('Descrição').fill('Criado por um teste.');
  const local = (minutes: number) => {
    const d = new Date(Date.now() + minutes * 60_000);
    return new Intl.DateTimeFormat('sv-SE', {
      dateStyle: 'short',
      timeStyle: 'short',
      timeZone: 'Europe/Lisbon',
    })
      .format(d)
      .replace(' ', 'T');
  };
  await page.getByLabel('Início').fill(local(10));
  await page.getByLabel('Fim').fill(local(5));
  await page.getByLabel('Organizador').fill('Equipa');
  await page.getByLabel('Local').fill('Matosinhos');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('O fim tem de ser depois do início.')).toBeVisible();
  await page.getByLabel('Fim').fill(local(120));
  await page.getByRole('button', { name: 'Guardar' }).click();
  await page.getByLabel('Procurar eventos').fill(tag);
  await page.getByRole('link', { name: `Códigos de ${title}` }).click();
  await expect(page.getByAltText(`Código QR de presença em ${title}`)).toBeVisible();
  await expect(page.getByText(/Usa etiquetas NTAG215/)).toBeVisible();

  // The typed code really confirms a presence.
  const code = (await page.getByTestId('typed-code').textContent())!.trim();
  // Node does not resolve *.localhost as browsers do.
  const api = process.env.E2E_API ?? 'http://localhost/api/v1';
  const login = await (await request.post(`${api}/auth/login`, { data: PERSON })).json();
  const presence = await request.post(`${api}/events/check-in`, {
    data: { code },
    headers: { Authorization: `Bearer ${login.tokens.accessToken}` },
  });
  expect(presence.status()).toBe(201);
  expect((await presence.json()).title).toBe(title);

  await page.getByRole('link', { name: 'Eventos', exact: true }).first().click();
  await page.getByLabel('Procurar eventos').fill(tag);
  await page.getByRole('button', { name: `Cancelar ${title}` }).click();
  await page.getByRole('button', { name: 'Cancelar evento' }).click();
  await expect(page.getByText('Nenhum evento aqui.')).toBeVisible();
});

test('opens every other page without errors', async () => {
  for (const name of ['Pessoas', 'Grupos e desafios', 'Denúncias', 'Avisos']) {
    await page.getByRole('link', { name, exact: true }).click();
    await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible();
    await expect(page.getByText('A carregar…')).toHaveCount(0);
    await expect(page.getByRole('alert')).toHaveCount(0);
  }
});

test('forgets the session on reload and refuses a normal account', async () => {
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length),
  ).toBe(0);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Administração' })).toBeVisible();
  await signIn(page, PERSON);
  await expect(page.getByRole('alert')).toHaveText('Esta área é só para a equipa do Legacy.');
});
