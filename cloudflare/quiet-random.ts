// Apple 라이브러리가 쓰는 jsrsasign은 불러올 때 난수를 만드는데, Workers는 요청 밖의 난수를 막는다.
// 불러오는 동안만 채우지 않은 값을 돌려준다. 우리는 jsrsasign을 인증서를 읽는 데만 쓰고, 열쇠나 서명은 만들지 않는다.
Object.defineProperty(globalThis.crypto, "getRandomValues", { value: (array: unknown) => array, configurable: true });
