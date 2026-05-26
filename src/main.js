// ============================================================
// TASK: debounce & throttle
// ============================================================
//
// 1) debounce(fn, wait, { leading=false, trailing=true })
//    - откладывает вызов fn до тишины в `wait` мс
//    - leading: вызвать сразу на первом invoke
//    - trailing: вызвать после паузы
//    - .cancel() — отменить запланированный вызов
//    - .flush() — выполнить запланированный сейчас и вернуть результат
//
// 2) throttle(fn, wait)
//    - не чаще одного вызова в `wait` мс
//    - последний вызов должен дойти (trailing)
//    - корректно прокидывает this и аргументы
//
// ============================================================

function debounce(fn, wait, options = {}) {
  const { leading = false, trailing = true } = options;
  let t = null;
  let isInvoked = false;
  let lastArgs = null;

  const debounced = (...args) => {
    lastArgs = args;

    if (t === null && leading) {
      fn.call(this, ...args);
      isInvoked = true;
    }

    clearTimeout(t);
    t = setTimeout(() => {
      if (trailing && !isInvoked) {
        fn.call(this, ...args);
      }

      t = null;
      isInvoked = false;
    }, wait);
  };

  debounced.cancel = () => {
    if (t) {
      clearTimeout(t);
    }
    t = null;
  };

  debounced.flush = () => {
    if (t) {
      const result = fn.call(this, ...lastArgs);
      debounced.cancel();
      return result;
    }
  };

  return debounced;
}

function throttle(fn, wait) {
  let isThrottled = false;
  let savedArgs;
  let savedThis;

  return function (...args) {
    if (isThrottled) {
      savedArgs = args;
      savedThis = this;
      return;
    }

    fn.call(this, ...args);
    isThrottled = true;

    setTimeout(() => {
      isThrottled = false;
      if (savedArgs) {
        fn.call(savedThis, ...savedArgs);

        savedArgs = null;
        savedThis = null;
      }
    }, wait);
  };
}

// ============================================================
// SMOKE TESTS
// ============================================================

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function assert(cond, msg) {
  if (!cond) throw new Error('FAIL: ' + msg);
  console.log('OK:  ' + msg);
}

async function testDebounce() {
  console.log('\n--- debounce ---');
  let calls = 0;
  let lastArg = null;
  const d = debounce((x) => {
    calls++;
    lastArg = x;
    return x * 2;
  }, 50);

  d(1);
  d(2);
  d(3);
  assert(calls === 0, 'не вызывается сразу');

  await sleep(80);
  assert(calls === 1, 'вызвался один раз после паузы');
  assert(lastArg === 3, 'с последним аргументом');

  // cancel
  d(10);
  d.cancel();
  await sleep(80);
  assert(calls === 1, 'cancel отменяет запланированный вызов');

  // flush
  d(20);
  const result = d.flush();
  assert(calls === 2, 'flush вызывает немедленно');
  assert(result === 40, 'flush возвращает результат fn');

  // leading
  let leadCalls = 0;
  const dl = debounce(
    () => {
      leadCalls++;
    },
    50,
    { leading: true, trailing: false }
  );
  dl();
  dl();
  dl();
  assert(leadCalls === 1, 'leading вызывает сразу');
  await sleep(80);
  assert(leadCalls === 1, 'trailing:false — не вызывается повторно');
}

async function testThrottle() {
  console.log('\n--- throttle ---');
  let calls = 0;
  let args = [];
  const t = throttle((x) => {
    calls++;
    args.push(x);
  }, 50);

  t(1);
  t(2);
  t(3);
  assert(calls === 1, 'первый вызов проходит сразу');
  assert(args[0] === 1, 'с первым аргументом');

  await sleep(80);
  assert(calls === 2, 'trailing вызов с последним аргументом');
  assert(args[1] === 3, 'аргумент = последний из подавленных');

  // this binding
  const obj = {
    val: 42,
    fn: throttle(function () {
      return this.val;
    }, 30),
  };
  obj.fn();
  await sleep(50);
  // если упало — значит this не пробрасывается
}

(async () => {
  await testDebounce();
  await testThrottle();
  console.log('\nAll smoke tests passed ✓');
})().catch((e) => console.error(e.message));
