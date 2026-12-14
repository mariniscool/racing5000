// Layout and touch: pause menu, held input, sound settings and first-visit lesson.
const keyDown=(code,repeat=false)=>window.dispatchEvent(new KeyboardEvent('keydown',{code,repeat}));
const keyUp=code=>window.dispatchEvent(new KeyboardEvent('keyup',{code}));
