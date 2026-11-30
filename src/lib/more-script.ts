// The second constant inline script (the first is boot-script.ts). It sits directly after the "More about me" <details>
// and closes it under 768 px before first paint, so a phone never shows the long list and then collapses it. The page
// island keeps it in step with matchMedia afterwards. Input-free, so Plan 5 can hash it for the CSP.
export const MORE_SCRIPT =
  'try{if(matchMedia("(max-width: 768px)").matches)document.currentScript.previousElementSibling.open=false}catch(e){}';
