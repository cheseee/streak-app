/* =====================================================================
   ТЕСТЫ ДЛЯ ЛОГИКИ ПРИЛОЖЕНИЯ
   ---------------------------------------------------------------------
   Каждый тест — это сценарий:
     1. Готовим входные данные (как будто пользователь отметил задачи)
     2. Вызываем функцию
     3. Сравниваем результат с ожидаемым
     4. Если не совпало — тест падает (ошибка), и мы видим, что логика сломалась.

   Запуск тестов (когда Node.js установлен):
     node logic.test.js

   Пока Node нет — файл можно читать как спецификацию "как должно работать".
   ===================================================================== */

const { calcStreak, calcBestStreak, recordCompletion, dateKey, dateOffset } = require('./logic.js');

// Простой счётчик результатов, чтобы в конце вывести сводку
let passed = 0;
let failed = 0;

/**
 * Проверяет, что actual === expected.
 * Если нет — кидает ошибку, тест считается проваленным.
 * Эта функция — мини-версия того, что делают библиотеки типа Jest/Vitest.
 */
function assertEqual(actual, expected, message) {
  if (actual === expected) {
    console.log('  ✓ ' + message);
    passed++;
  } else {
    console.log('  ✗ ' + message);
    console.log('    Ожидал: ' + expected + ', получил: ' + actual);
    failed++;
  }
}

// ====== ТЕСТ: calcStreak (серия дней) ======

console.log('\nТЕСТ: calcStreak — серия дней подряд');

// Сценарий 1: пустая карта → серия 0
(function () {
  const result = calcStreak({});
  assertEqual(result, 0, 'Пустая карта → серия 0');
})();

// Сценарий 2: активность только сегодня → серия 1
(function () {
  const data = { [dateOffset(0)]: 1 };
  const result = calcStreak(data);
  assertEqual(result, 1, 'Только сегодня → серия 1');
})();

// Сценарий 3: сегодня + вчера → серия 2
(function () {
  const data = { [dateOffset(0)]: 1, [dateOffset(-1)]: 2 };
  const result = calcStreak(data);
  assertEqual(result, 2, 'Сегодня + вчера → серия 2');
})();

// Сценарий 4: активность вчера, сегодня пусто → льгота, серия 1 (не 0!)
// Это проверка «мягкого» правила: день ещё не потерян
(function () {
  const data = { [dateOffset(-1)]: 1 };
  const result = calcStreak(data);
  assertEqual(result, 1, 'Вчера есть, сегодня пусто → льгота, серия 1');
})();

// Сценарий 5: разрыв в 2 дня назад → серия обрывается
(function () {
  const data = {
    [dateOffset(0)]: 1,
    [dateOffset(-1)]: 1,
    // -2 пропускаем (разрыв)
    [dateOffset(-3)]: 1
  };
  const result = calcStreak(data);
  assertEqual(result, 2, 'Разрыв 2 дня назад → серия только 2 (сегодня+вчера)');
})();

// Сценарий 6: серия 5 дней подряд
(function () {
  const data = {};
  for (let i = 0; i < 5; i++) data[dateOffset(-i)] = 1;
  const result = calcStreak(data);
  assertEqual(result, 5, '5 дней подряд → серия 5');
})();

// ====== ТЕСТ: calcBestStreak (рекорд) ======

console.log('\nТЕСТ: calcBestStreak — рекорд серии за всю историю');

(function () {
  assertEqual(calcBestStreak({}), 0, 'Пустая карта → рекорд 0');
})();

(function () {
  const data = {};
  for (let i = 0; i < 7; i++) data[dateOffset(-i)] = 1;
  assertEqual(calcBestStreak(data), 7, '7 дней подряд → рекорд 7');
})();

(function () {
  // Две серии: 3 дня и 5 дней. Рекорд должен быть 5.
  const data = {};
  // Первая серия: сегодня и 2 дня назад (3 дня)
  data[dateOffset(0)] = 1;
  data[dateOffset(-1)] = 1;
  data[dateOffset(-2)] = 1;
  // Разрыв
  // Вторая серия: 5 дней начиная с -10
  for (let i = 10; i <= 14; i++) data[dateOffset(-i)] = 1;
  assertEqual(calcBestStreak(data), 5, 'Две серии (3 и 5) → рекорд 5');
})();

// ====== ТЕСТ: recordCompletion (регистрация выполнения) ======

console.log('\nТЕСТ: recordCompletion — отметка задачи');

// Отметка задачи добавляет +1 к сегодняшнему дню
(function () {
  const result = recordCompletion({}, true);
  assertEqual(result[dateOffset(0)], 1, 'Первая отметка сегодня → count = 1');
})();

// Двойная отметка → count = 2
(function () {
  let data = {};
  data = recordCompletion(data, true);
  data = recordCompletion(data, true);
  assertEqual(data[dateOffset(0)], 2, 'Две отметки сегодня → count = 2');
})();

// Снятие отметки уменьшает счётчик
(function () {
  let data = { [dateOffset(0)]: 2 };
  data = recordCompletion(data, false);
  assertEqual(data[dateOffset(0)], 1, 'Сняли одну из двух → count = 1');
})();

// Снятие последней отметки удаляет ключ (не оставляет count: 0)
(function () {
  let data = { [dateOffset(0)]: 1 };
  data = recordCompletion(data, false);
  assertEqual(data[dateOffset(0)], undefined, 'Сняли последнюю → ключ удалён');
})();

// ====== ИТОГ ======

console.log('\n────────────────────────');
console.log('Пройдено: ' + passed + ' | Провалено: ' + failed);
if (failed === 0) {
  console.log('✅ ВСЕ ТЕСТЫ ЗЕЛЁНЫЕ');
} else {
  console.log('❌ ЕСТЬ ПРОВАЛЕННЫЕ ТЕСТЫ');
  process.exit(1); // код ошибки — важно для CI
}
