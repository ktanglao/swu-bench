const fs=require('fs'),h=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
const a=h.indexOf('window.CARDS=['),window={};eval(h.slice(a,h.indexOf('</script>',a)));
const by={};for(const c of window.CARDS)for(const i of c.ids||[c.id])by[i]=c;
const p0=h.indexOf('const D=(leader'),PRE=eval(h.slice(p0,h.indexOf('const ROLES='))+';PRE');
module.exports={by,PRE,C:window.CARDS};
