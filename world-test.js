'use strict';
// A bare 500 m, only at ?world=test: what a world looks like that brings nothing
// but a route. Tests and tools drive it; it isn't on any menu.
addWorld('test',{name:'Test World',length:500,hidden:true,
 bends:[[60,140,.6],[220,180,-.9]],
 height:s=>4+3*Math.sin(s/90),hills:false
});
