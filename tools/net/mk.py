import sys
s=open(__import__('os').path.join(__import__('os').path.dirname(__file__), '..', '..', 'index.html')).read()
s=s.replace("const RELAY = '';","const RELAY = 'ws://127.0.0.1:8080';",1)
end="})(); /*SEALED*/"
assert s.count(end)==1
s=s.replace(end,"window.__T={get net(){return net},get scene(){return scene},set scene(v){scene=v},get m(){return m},setup,netHost,netJoin,hostKind,pickCourt,onlinePick,startRoom,guestAway,get notices(){return typeof notice!=='undefined'?notice:null}};\n"+end)
open(sys.argv[1],'w').write(s)
