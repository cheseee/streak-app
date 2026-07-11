/* =====================================================================
   ЛОГИКА ПРИЛОЖЕНИЯ (чистая, без интерфейса)
   ---------------------------------------------------------------------
   Этот файл содержит ТОЛЬКО расчёты и работу с данными.
   Никакого DOM (document, кнопок, отрисовки) здесь нет.
   Благодаря этому логику можно тестировать без браузера — в Node.js.
   ===================================================================== */

// ----- РАБОТА С ДАТАМИ -----

/** Возвращает дату в формате "YYYY-MM-DD" (без времени). Удобно как ключ. */
function dateKey(date) {
  const d = new Date(date);
  return d.getFullYear() + '-' +
         String(d.getMonth() + 1).padStart(2, '0') + '-' +
         String(d.getDate()).padStart(2, '0');
}

/** Сегодняшняя дата в формате ключа. */
function todayKey() {
  return dateKey(new Date());
}

/** Возвращает дату, сдвинутую на N дней от текущей. При days=1 — завтра, -1 — вчера. */
function dateOffset(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return dateKey(d);
}

// ----- РАСЧЁТ СЕРИИ (STREAK) -----

/**
 * Считает длину текущей серии дней подряд с активностью.
 *
 * Логика:
 *  - Если сегодня есть выполнения — считаем от сегодня назад.
 *  - Если сегодня пусто, но вчера было — даём «льготу»: серия до вчера (день не потерян, ещё можно отметиться).
 *  - Иначе серия = 0.
 *
 * @param {Object} completedDays - карта { "YYYY-MM-DD": количество }
 * @returns {number} - длина серии в днях
 */
function calcStreak(completedDays) {
  const today = todayKey();
  const yesterday = dateOffset(-1);

  // Определяем стартовую точку
  let cursor;
  if ((completedDays[today] || 0) > 0) {
    cursor = new Date();
  } else if ((completedDays[yesterday] || 0) > 0) {
    cursor = new Date(Date.now() - 86400000);
  } else {
    return 0;
  }

  let streak = 0;
  // Идём назад, пока находим дни с активностью
  while (true) {
    const key = dateKey(cursor);
    if ((completedDays[key] || 0) > 0) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

// ----- ПЕРЕВЫЧИСЛЕНИЕ BEST STREAK -----
/**
 * Возвращает максимальную длину серии за всю историю.
 * Полностью пересчитывает по карте активности (для честности/тестов).
 */
function calcBestStreak(completedDays) {
  const keys = Object.keys(completedDays).filter(k => completedDays[k] > 0).sort();
  if (keys.length === 0) return 0;

  let best = 1;
  let current = 1;
  for (let i = 1; i < keys.length; i++) {
    const prev = new Date(keys[i - 1]);
    const curr = new Date(keys[i]);
    const diff = Math.round((curr - prev) / 86400000);
    if (diff === 1) {
      current++;
      if (current > best) best = current;
    } else {
      current = 1;
    }
  }
  return best;
}

// ----- РЕГИСТРАЦИЯ ВЫПОЛНЕНИЯ -----

/**
 * Обновляет карту активности при отметке/снятии задачи.
 * @param {Object} completedDays - карта активности (мутируется)
 * @param {boolean} isNowDone - задача отмечена (true) или снята (false)
 * @returns {Object} - обновлённая карта
 */
function recordCompletion(completedDays, isNowDone) {
  const key = todayKey();
  const updated = { ...completedDays };
  if (isNowDone) {
    updated[key] = (updated[key] || 0) + 1;
  } else {
    updated[key] = Math.max(0, (updated[key] || 0) - 1);
    if (updated[key] === 0) delete updated[key];
  }
  return updated;
}

// ----- ЭКСПОРТ ДЛЯ ТЕСТОВ -----
// В Node.js (при тестах) функции станут доступны через require/module.exports.
// В браузере (через index.html) функции останутся глобальными — как раньше.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    dateKey,
    todayKey,
    dateOffset,
    calcStreak,
    calcBestStreak,
    recordCompletion
  };
}
