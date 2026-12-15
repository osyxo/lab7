// Замінює спецсимволи HTML, щоб текст користувача не став тегом або скриптом (захист від XSS).
function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function renderPage(title, content) {
  return `<!DOCTYPE html>
<html lang="uk">
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(title)}</title>
</head>
<body>
  <h1>${escapeHtml(title)}</h1>
  ${content}
  <p><a href="/RegisterForm.html">Зареєструвати річ</a> | <a href="/SearchForm.html">Знайти річ</a></p>
</body>
</html>`;
}

export function renderItemPage(title, item) {
  let photo = '';
  if (item.photoUrl) {
    photo = `<p>Фото: <a href="${item.photoUrl}">${item.photoUrl}</a></p>`;
  } else if (item.photoUrl === null) {
    photo = '<p>Фото: не завантажено</p>';
  }

  return renderPage(title, `<p>Ідентифікатор: <b>${item.id}</b></p>
  <p>Назва: ${escapeHtml(item.name)}</p>
  <p>Опис: ${escapeHtml(item.description || 'немає')}</p>
  ${photo}`);
}

export function renderErrorPage(status, message) {
  return renderPage(`Помилка ${status}`, `<p>${escapeHtml(message)}</p>`);
}
