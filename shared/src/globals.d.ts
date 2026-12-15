// Globals that both browsers and Node have. shared/ is checked without the DOM and Node types (so code here
// cannot use either by mistake), so the ones it needs are declared here.

/** A deep copy of a value, as in the HTML standard: https://html.spec.whatwg.org/multipage/structured-data.html */
declare function structuredClone<T>(value: T): T;
