/*
 * CSS and url() screening for SVG uploads: only local #fragment references
 * survive; anything that can fetch, script or hide behind escapes is unsafe.
 */

/** A local reference such as '#leaf'. */
export const FRAGMENT_REF = /^#[A-Za-z_][\w.:-]{0,200}$/;
const URL_FUNCTION = /url\s*\(\s*(['"]?)([^)'"]*)\1\s*\)/gi;

/** True when the text contains a url(…) that does not point at a local #fragment. */
export function hasExternalUrl(text) {
  if (!/url\s*\(/i.test(text)) return false;
  let safe = true;
  const rest = text.replace(URL_FUNCTION, (_m, _q, target) => {
    if (!FRAGMENT_REF.test(target.trim())) safe = false;
    return '';
  });
  return !safe || /url\s*\(/i.test(rest);
}

/** CSS with comments replaced by spaces (comments can hide tokens). */
export const stripCssComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, ' ');

const UNSAFE_CSS =
  /@import|@font-face|@namespace|expression\s*\(|javascript:|vbscript:|behaviou?r\s*:|-moz-binding/i;

/** CSS that can fetch, script or escape its way past the checks (escapes and '<' are refused outright). */
export function isUnsafeCss(css) {
  const text = stripCssComments(css);
  return /[\\<]/.test(text) || UNSAFE_CSS.test(text) || hasExternalUrl(text);
}
