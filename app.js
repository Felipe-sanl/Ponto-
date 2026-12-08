(function(){
  var FB_CONFIG={
    apiKey:"AIzaSyC4xQNBtTYJHGx5oWJ61798RxEsdbzzuEg",
    authDomain:"ponto-c687a.firebaseapp.com",
    projectId:"ponto-c687a",
    storageBucket:"ponto-c687a.firebasestorage.app",
    messagingSenderId:"481617250807",
    appId:"1:481617250807:web:23e56ed10eb8631c4886f2"
  };
  var LEGACY_KEY='registro-ponto-v1',NAME_KEY='ponto-nome',DISMISS_KEY='ponto-import-dispensado';
  var ETAPAS=[
    {k:'in',   label:'Chegada',  short:'Chegada', btn:'Registrar chegada'},
    {k:'lunch',label:'Almoço',   short:'Almoço',  btn:'Registrar saída para o almoço'},
    {k:'back', label:'Retorno',  short:'Retorno', btn:'Registrar retorno do almoço'},
    {k:'out',  label:'Saída',    short:'Saída',   btn:'Finalizar o dia'}
  ];
  var DIAS_DA_SEMANA=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
  var elemento=function(id){return document.getElementById(id)};
  var pad=function(n){return String(n).padStart(2,'0')};
  var chaveDaData=function(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
  var horaMinuto=function(d){return pad(d.getHours())+':'+pad(d.getMinutes())};
  var dataDaChave=function(k){var p=k.split('-').map(Number);return new Date(p[0],p[1]-1,p[2])};
  var dataBrasileira=function(k){var p=k.split('-');return p[2]+'/'+p[1]+'/'+p[0]};
  var minutosDaHora=function(t){var p=t.split(':').map(Number);return p[0]*60+p[1]};
  var formatarTotal=function(m){return Math.floor(m/60)+'h'+pad(m%60)};
  function lerArmazenamentoLocal(k){try{return localStorage.getItem(k)}catch(e){return null}}
  function gravarArmazenamentoLocal(k,v){try{localStorage.setItem(k,v)}catch(e){}}
  function dividirEmLotes(a,n){var o=[];for(var i=0;i<a.length;i+=n)o.push(a.slice(i,i+n));return o}

  /* registros antigos guardados só neste celular (versão sem login) */
  var legacy=(function(){
    try{var o=JSON.parse(lerArmazenamentoLocal(LEGACY_KEY));if(o&&typeof o==='object'&&o.users)return o}catch(e){}
    return {users:{}};
  })();
  function salvarRegistrosAntigosNoCelular(){gravarArmazenamentoLocal(LEGACY_KEY,JSON.stringify(legacy))}

  /* Total trabalhado: null = incompleto, -1 = horários fora de ordem */
  function calcularTotal(registro){
    if(!registro||!registro.in||!registro.out)return null;
    var temSaidaAlmoco=!!registro.lunch,temRetornoAlmoco=!!registro.back;
    if(temSaidaAlmoco!==temRetornoAlmoco)return null;
    var minutosTrabalhados=minutosDaHora(registro.out)-minutosDaHora(registro.in);
    if(temSaidaAlmoco){
      var minutosDeAlmoco=minutosDaHora(registro.back)-minutosDaHora(registro.lunch);
      if(minutosDeAlmoco<0)return -1;
      minutosTrabalhados-=minutosDeAlmoco;
    }
    return minutosTrabalhados>=0?minutosTrabalhados:-1;
  }
  function textoDoTotal(registro){
    var totalMinutos=calcularTotal(registro);
    if(totalMinutos===null)return '--';
    if(totalMinutos<0)return 'Verificar';
    return formatarTotal(totalMinutos);
  }

  var toastTimer=null;
  function mostrarAviso(msg){
    var el=elemento('toast');el.textContent=msg;el.hidden=false;
    clearTimeout(toastTimer);toastTimer=setTimeout(function(){el.hidden=true},2800);
  }

  /* tela de abertura com frase */
  var PHRASES=[
    'Cada hora registrada é um dia bem contado.',
    'Hoje é um bom dia para fazer o seu melhor.',
    'Comece leve, termine orgulhoso.',
    'Pequenos registros, grandes conquistas.',
    'Seu tempo vale ouro. Registre com tranquilidade.',
    'Organização é o primeiro passo de um bom dia.',
    'Bom trabalho começa com um bom começo.',
    'Respire fundo e tenha um ótimo expediente.',
    'Faça o dia valer a pena.',
    'Um passo de cada vez chega longe.'
  ];
  (function(){
    var sp=elemento('splash'),now=new Date();
    var h=now.getHours(),m=now.getMinutes(),sec=now.getSeconds();
    var hi=h<12?'Bom dia':(h<18?'Boa tarde':'Boa noite');
    var nm=lerArmazenamentoLocal(NAME_KEY);
    elemento('splashHi').textContent=nm?hi+', '+nm:hi;
    elemento('spTime').textContent=pad(h)+':'+pad(m);

    function definirPonteiroDoRelogio(id,deg,spin){var el=elemento(id);el.style.setProperty('--a',deg+'deg');el.style.setProperty('--spin',spin+'deg')}
    definirPonteiroDoRelogio('spHour',(h%12)*30+m*0.5,360);
    definirPonteiroDoRelogio('spMin',m*6+sec*0.1,720);
    definirPonteiroDoRelogio('spSec',sec*6,1080);

    var NS='http://www.w3.org/2000/svg',ticks=elemento('spTicks');
    for(var i=0;i<12;i++){
      var ln=document.createElementNS(NS,'line'),major=i%3===0;
      ln.setAttribute('x1','100');ln.setAttribute('y1','10');
      ln.setAttribute('x2','100');ln.setAttribute('y2',major?'26':'19');
      ln.setAttribute('transform','rotate('+(i*30)+' 100 100)');
      ln.setAttribute('class','sp-atualizarRelogio'+(major?' maj':''));
      ln.style.setProperty('--i',i);
      ticks.appendChild(ln);
    }

    var words=PHRASES[Math.floor(Math.random()*PHRASES.length)].replace(/[.]$/,'').split(' ');
    var q=elemento('splashQuote');
    words.forEach(function(w,i){
      var span=document.createElement('span');
      span.className='w'+(i===words.length-1?' pop':'');
      span.style.setProperty('--i',i);
      span.textContent=w+(i===words.length-1?'.':'');
      q.appendChild(span);
      if(i<words.length-1)q.appendChild(document.createTextNode(' '));
    });

    var closed=false;
    function close(){
      if(closed)return;closed=true;
      sp.classList.add('out');
      setTimeout(function(){sp.hidden=true},500);
    }
    sp.addEventListener('click',close);
    sp.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();close()}});
    sp.focus();
  })();


  /* Firebase */
  if(!window.firebase||!firebase.initializeApp){
    elemento('boot').textContent='Não foi possível carregar o app. Confira a internet e abra de novo.';
    return;
  }
  firebase.initializeApp(FB_CONFIG);
  var auth=firebase.auth();
  auth.languageCode='pt-BR';
  var db=firebase.firestore();

  var me=null,records={},loaded=false,unsub=null,loadTimer=null,signingUp=false,saving=false,formDirty=false;

  function colecaoDeRegistros(){return db.collection('users').doc(me.uid).collection('records')}
  function referenciaDoRegistro(k){return colecaoDeRegistros().doc(k)}
  function aguardarConfirmacao(p){
    return Promise.race([p,new Promise(function(_,rej){setTimeout(function(){rej({code:'app/timeout'})},10000)})]);
  }
  function podeSalvar(){
    if(!loaded){mostrarAviso('Aguarde os registros carregarem.');return false}
    if(!navigator.onLine){mostrarAviso('Sem internet. Conecte-se para salvar.');return false}
    return true;
  }
  function mostrarErroAoSalvar(err){
    var c=err&&err.code;
    mostrarAviso(c==='app/timeout'?'Sem confirmação da internet. Confira o histórico.'
      :c==='permission-denied'?'Sem permissão para salvar. Saia e entre de novo.'
      :'Não foi possível salvar. Tente de novo.');
  }

  /* telas */
  function mostrarTela(v){
    elemento('boot').hidden=v!=='boot';
    elemento('authView').hidden=v!=='auth';
    elemento('appView').hidden=v!=='app';
  }
  var FORMS={login:'fLogin',signup:'fSignup',forgot:'fForgot'};
  function mostrarAcesso(mode){
    mostrarTela('auth');
    Object.keys(FORMS).forEach(function(m){elemento(FORMS[m]).hidden=m!==mode});
  }
  function mostrarMensagem(id,msg){var el=elemento(id);el.textContent=msg||'';el.hidden=!msg}
  function limparMensagens(){['eLogin','eSignup','eForgot','oForgot'].forEach(function(id){mostrarMensagem(id,'')})}
  function definirBotaoOcupado(btn,on,label){
    if(on){btn.dataset.l=btn.textContent;btn.textContent=label;btn.disabled=true}
    else{btn.disabled=false;if(btn.dataset.l)btn.textContent=btn.dataset.l}
  }
  document.querySelectorAll('[data-go]').forEach(function(b){
    b.addEventListener('click',function(){limparMensagens();mostrarAcesso(b.getAttribute('data-go'))});
  });

  function mensagemDeAutenticacao(err){
    var m={
      'auth/invalid-email':'E-mail inválido.',
      'auth/invalid-credential':'E-mail ou PIN incorreto.',
      'auth/invalid-login-credentials':'E-mail ou PIN incorreto.',
      'auth/wrong-password':'E-mail ou PIN incorreto.',
      'auth/user-not-found':'E-mail ou PIN incorreto.',
      'auth/email-already-in-use':'Esse e-mail já tem acesso. Use Entrar.',
      'auth/weak-password':'O PIN precisa ter 6 números.',
      'auth/too-many-requests':'Muitas tentativas. Espere alguns minutos e tente de novo.',
      'auth/network-request-failed':'Sem internet. Conecte-se e tente de novo.',
      'auth/user-disabled':'Esse acesso foi desativado.',
      'auth/operation-not-allowed':'O login por e-mail não está ativado no Firebase.'
    };
    return m[err&&err.code]||'Não foi possível concluir. Tente de novo.';
  }

  /* entrar */
  elemento('fLogin').addEventListener('submit',function(e){
    e.preventDefault();limparMensagens();
    var em=elemento('lEmail').value.trim(),pin=elemento('lPin').value;
    if(!em||!pin){mostrarMensagem('eLogin','Digite o e-mail e o PIN.');return}
    var btn=elemento('bLogin');definirBotaoOcupado(btn,true,'Entrando…');
    auth.signInWithEmailAndPassword(em,pin).then(function(){
      elemento('lPin').value='';
    }).catch(function(err){mostrarMensagem('eLogin',mensagemDeAutenticacao(err))}).then(function(){definirBotaoOcupado(btn,false)});
  });

  /* criar acesso */
  function criarOuEntrar(email,pin){
    return auth.createUserWithEmailAndPassword(email,pin).then(function(r){
      return {user:r.user,fresh:true};
    },function(err){
      if(err&&err.code==='auth/email-already-in-use'){
        return auth.signInWithEmailAndPassword(email,pin).then(function(r){
          return {user:r.user,fresh:false};
        },function(){
          var e2=new Error('exists');e2.code='app/email-exists';throw e2;
        });
      }
      throw err;
    });
  }
  elemento('fSignup').addEventListener('submit',function(e){
    e.preventDefault();limparMensagens();
    var name=elemento('sName').value.trim().replace(/\s+/g,' '),
        email=elemento('sEmail').value.trim(),
        pin=elemento('sPin').value,pin2=elemento('sPin2').value,
        code=elemento('sCode').value.trim();
    if(!name){mostrarMensagem('eSignup','Digite seu nome.');return}
    if(!email){mostrarMensagem('eSignup','Digite seu e-mail.');return}
    if(!/^\d{6}$/.test(pin)){mostrarMensagem('eSignup','O PIN precisa ter exatamente 6 números.');return}
    if(pin!==pin2){mostrarMensagem('eSignup','Os dois PINs são diferentes.');return}
    if(!code){mostrarMensagem('eSignup','Digite o código da empresa.');return}
    var btn=elemento('bSignup');definirBotaoOcupado(btn,true,'Criando…');
    signingUp=true;
    var info=null;
    criarOuEntrar(email,pin).then(function(r){
      info=r;
      var u=r.user,ref=db.collection('users').doc(u.uid);
      return ref.get().then(function(s){
        if(s.exists)return;
        return ref.set({name:name,email:u.email,code:code,createdAt:firebase.firestore.FieldValue.serverTimestamp()});
      });
    }).then(function(){
      signingUp=false;
      gravarArmazenamentoLocal(NAME_KEY,name);
      elemento('sPin').value='';elemento('sPin2').value='';
      iniciarSessao(auth.currentUser);
    }).catch(function(err){
      signingUp=false;
      var denied=err&&err.code==='permission-denied';
      var undo=Promise.resolve();
      if(denied&&info){
        undo=info.fresh?info.user.delete().catch(function(){return auth.signOut()}):auth.signOut();
      }
      undo.then(function(){
        mostrarAcesso('signup');
        mostrarMensagem('eSignup',denied?'Código da empresa incorreto.'
          :(err&&err.code==='app/email-exists')?'Esse e-mail já tem acesso com outro PIN. Use Entrar ou Esqueci meu PIN.'
          :mensagemDeAutenticacao(err));
      });
    }).then(function(){definirBotaoOcupado(btn,false)});
  });

  /* esqueci o PIN */
  elemento('fForgot').addEventListener('submit',function(e){
    e.preventDefault();limparMensagens();
    var em=elemento('fEmail').value.trim();
    if(!em){mostrarMensagem('eForgot','Digite seu e-mail.');return}
    var btn=elemento('bForgot');definirBotaoOcupado(btn,true,'Enviando…');
    auth.sendPasswordResetEmail(em).then(function(){
      mostrarMensagem('oForgot','Se esse e-mail tiver acesso, enviamos um link para criar um novo PIN. Veja também a caixa de spam. Na página do link, use 6 números.');
    }).catch(function(err){mostrarMensagem('eForgot',mensagemDeAutenticacao(err))}).then(function(){definirBotaoOcupado(btn,false)});
  });

  /* sessão */
  auth.onAuthStateChanged(function(u){
    if(u){if(!signingUp)iniciarSessao(u)}
    else{encerrarSessao();if(elemento('authView').hidden)mostrarAcesso('login')}
  });

  function encerrarSessao(){
    if(unsub){unsub();unsub=null}
    clearTimeout(loadTimer);
    me=null;records={};loaded=false;formDirty=false;
    fecharMenu();
  }

  function iniciarSessao(u){
    if(unsub){unsub();unsub=null}
    clearTimeout(loadTimer);
    me={uid:u.uid,email:u.email||'',name:lerArmazenamentoLocal(NAME_KEY)||u.email||''};
    records={};loaded=false;
    mostrarTela('boot');elemento('boot').textContent='Entrando…';
    db.collection('users').doc(u.uid).get().then(function(s){
      if(!s.exists){
        return auth.signOut().then(function(){
          mostrarAcesso('login');
          mostrarMensagem('eLogin','Cadastro incompleto. Toque em Criar meu acesso e informe o código da empresa.');
        });
      }
      var d=s.data()||{};
      me.name=String(d.name||me.email);gravarArmazenamentoLocal(NAME_KEY,me.name);
      abrirAplicativo();
    }).catch(function(){
      abrirAplicativo();
      mostrarAvisoDeConexao('Sem conexão. Conecte-se à internet para ver e salvar seus registros.');
    });
  }

  function mostrarAvisoDeConexao(msg){
    elemento('netNote').hidden=!msg;
    if(msg)elemento('netText').textContent=msg;
  }
  elemento('netRetry').addEventListener('click',function(){if(auth.currentUser)iniciarSessao(auth.currentUser)});

  function abrirAplicativo(){
    mostrarTela('app');
    elemento('userName').textContent=me.name;
    elemento('mDate').value=chaveDaData(new Date());
    carregarFormulario(elemento('mDate').value);
    renderizarTela();atualizarRelogio();
    loadTimer=setTimeout(function(){
      if(!loaded)mostrarAvisoDeConexao('Não foi possível carregar seus registros. Confira a internet.');
    },8000);
    unsub=colecaoDeRegistros().onSnapshot({includeMetadataChanges:true},function(snap){
      if(snap.metadata.fromCache&&!loaded)return;
      var first=!loaded,r={};
      snap.forEach(function(d){r[d.id]=d.data()});
      records=r;loaded=true;
      clearTimeout(loadTimer);mostrarAvisoDeConexao('');
      if(first||!formDirty)carregarFormulario(elemento('mDate').value);
      renderizarTela();
    },function(){
      if(!loaded)mostrarAvisoDeConexao('Não foi possível carregar seus registros. Confira a internet.');
    });
  }

  /* relógio */
  var shownDay=chaveDaData(new Date());
  function atualizarRelogio(){
    if(!me)return;
    var now=new Date();
    elemento('clock').textContent=pad(now.getHours())+':'+pad(now.getMinutes())+':'+pad(now.getSeconds());
    elemento('dateLine').textContent=DIAS_DA_SEMANA[now.getDay()]+', '+dataBrasileira(chaveDaData(now));
    var k=chaveDaData(now);
    if(k!==shownDay){shownDay=k;renderizarHoje()}
  }
  setInterval(atualizarRelogio,1000);

  /* hoje */
  function renderizarHoje(){
    var rec=records[chaveDaData(new Date())]||{};
    var next=ETAPAS.find(function(s){return !rec[s.k]});
    var btn=elemento('nowBtn');
    if(!loaded){btn.disabled=true;btn.textContent='Carregando…'}
    else if(next){btn.disabled=saving;btn.textContent=next.btn}
    else{btn.disabled=true;btn.textContent='Dia finalizado'}
    var box=elemento('slots');box.replaceChildren();
    ETAPAS.forEach(function(s){
      var b=document.createElement('button');
      b.type='button';
      b.className='etapa-dia'+(rec[s.k]?'':' etapa-vazia')+(loaded&&next&&next.k===s.k?' proxima-etapa':'');
      var l=document.createElement('span');l.textContent=s.short;
      var v=document.createElement('b');v.textContent=rec[s.k]||'--:--';
      b.append(l,v);
      b.setAttribute('aria-label','Editar '+s.label);
      b.addEventListener('click',function(){
        elemento('mDate').value=chaveDaData(new Date());carregarFormulario(elemento('mDate').value);
        focarCampoDoRegistro('m_'+s.k);
      });
      box.appendChild(b);
    });
    elemento('todayTotal').textContent=textoDoTotal(rec);
  }
  function focarCampoDoRegistro(focusId){
    elemento('manualCard').scrollIntoView({behavior:'smooth',block:'start'});
    setTimeout(function(){var el=elemento(focusId);if(el)el.focus({preventScroll:true})},350);
  }

  /* botão automático */
  elemento('nowBtn').addEventListener('click',function(){
    if(saving||!podeSalvar())return;
    var now=new Date(),k=chaveDaData(now),r=records[k]||{};
    var step=ETAPAS.find(function(s){return !r[s.k]});
    if(!step)return;
    var t=horaMinuto(now),patch={};patch[step.k]=t;
    saving=true;elemento('nowBtn').disabled=true;
    aguardarConfirmacao(referenciaDoRegistro(k).set(patch,{merge:true})).then(function(){
      mostrarAviso(step.label+' registrada às '+t);
    }).catch(mostrarErroAoSalvar).then(function(){saving=false;renderizarHoje()});
  });

  /* registro manual */
  function carregarFormulario(k){
    var r=records[k]||{};
    ETAPAS.forEach(function(s){elemento('m_'+s.k).value=r[s.k]||''});
    elemento('mDelete').hidden=!records[k];
    formDirty=false;
    restaurarBotaoApagar();
  }
  elemento('mDate').addEventListener('change',function(){if(elemento('mDate').value)carregarFormulario(elemento('mDate').value)});
  ETAPAS.forEach(function(s){elemento('m_'+s.k).addEventListener('input',function(){formDirty=true})});
  elemento('mSave').addEventListener('click',function(){
    var k=elemento('mDate').value;
    if(!k){mostrarAviso('Escolha a data');return}
    if(!podeSalvar())return;
    var r={};
    ETAPAS.forEach(function(s){var v=elemento('m_'+s.k).value;if(v)r[s.k]=v});
    var p,msg;
    if(!Object.keys(r).length){
      if(!records[k]){mostrarAviso('Nada preenchido');return}
      p=referenciaDoRegistro(k).delete();msg='Registro do dia removido';
    }else{
      p=referenciaDoRegistro(k).set(r);msg='Registro de '+dataBrasileira(k)+' salvo';
    }
    aguardarConfirmacao(p).then(function(){mostrarAviso(msg);carregarFormulario(k)}).catch(mostrarErroAoSalvar);
  });
  var delTimer=null,delArmed=false;
  function restaurarBotaoApagar(){delArmed=false;clearTimeout(delTimer);elemento('mDelete').textContent='Apagar dia'}
  elemento('mDelete').addEventListener('click',function(){
    var k=elemento('mDate').value;
    if(!delArmed){
      delArmed=true;elemento('mDelete').textContent='Toque de novo para apagar';
      delTimer=setTimeout(restaurarBotaoApagar,4000);return;
    }
    if(!podeSalvar())return;
    aguardarConfirmacao(referenciaDoRegistro(k).delete()).then(function(){mostrarAviso('Registro de '+dataBrasileira(k)+' apagado');carregarFormulario(k)}).catch(mostrarErroAoSalvar);
  });

  /* histórico */
  function renderizarHistorico(){
    var box=elemento('history');box.replaceChildren();
    if(!loaded){
      var l=document.createElement('div');l.className='estado-vazio';l.textContent='Carregando seus registros…';
      box.appendChild(l);return;
    }
    var keys=Object.keys(records).sort().reverse();
    if(!keys.length){
      var p=document.createElement('div');p.className='estado-vazio';
      p.textContent='Nenhum registro ainda. Toque em Registrar agora ou use o registro manual.';
      box.appendChild(p);return;
    }
    keys.forEach(function(k){
      var r=records[k];
      var b=document.createElement('button');b.type='button';b.className='item-historico';
      var d=document.createElement('span');d.className='data-historico';
      d.textContent=DIAS_DA_SEMANA[dataDaChave(k).getDay()].slice(0,3)+', '+dataBrasileira(k);
      var t=document.createElement('span');t.className='total-historico';t.textContent=textoDoTotal(r);
      var times=document.createElement('span');times.className='horarios-historico';
      times.textContent=ETAPAS.map(function(s){return r[s.k]||'--:--'}).join('  ');
      b.append(d,t,times);
      b.addEventListener('click',function(){elemento('mDate').value=k;carregarFormulario(k);focarCampoDoRegistro('m_in')});
      box.appendChild(b);
    });
  }
  function renderizarTela(){renderizarHoje();renderizarHistorico();renderizarImportacao()}

  /* registros antigos deste celular */
  var importForce=false;
  function limparRegistrosAntigos(rec){
    var out={};
    Object.keys(rec||{}).forEach(function(k){
      if(!/^\d{4}-\d{2}-\d{2}$/.test(k))return;
      var r=rec[k],c={};
      ETAPAS.forEach(function(s){var v=r&&r[s.k];if(typeof v==='string'&&/^\d{2}:\d{2}$/.test(v))c[s.k]=v});
      if(Object.keys(c).length)out[k]=c;
    });
    return out;
  }
  function listarRegistrosAntigos(){
    return Object.keys(legacy.users||{}).map(function(k){
      var u=legacy.users[k];return {key:k,name:u.name||k,days:limparRegistrosAntigos(u.records)};
    }).filter(function(x){return Object.keys(x.days).length});
  }
  function renderizarImportacao(){
    var list=listarRegistrosAntigos();
    elemento('miImport').hidden=!list.length;
    var show=loaded&&list.length&&(importForce||!lerArmazenamentoLocal(DISMISS_KEY));
    elemento('importNote').hidden=!show;
    if(!show)return;
    var box=elemento('importBtns');box.replaceChildren();
    list.forEach(function(x){
      var n=Object.keys(x.days).length;
      var b=document.createElement('button');b.type='button';b.className='botao';
      b.textContent='Enviar registros de '+x.name+' ('+n+(n===1?' dia)':' dias)');
      b.addEventListener('click',function(){importarRegistrosAntigos(x.key)});
      box.appendChild(b);
    });
  }
  function importarRegistrosAntigos(key){
    if(!podeSalvar())return;
    var x=listarRegistrosAntigos().find(function(i){return i.key===key});
    if(!x)return;
    var days=Object.keys(x.days).filter(function(k){return !records[k]});
    var skipped=Object.keys(x.days).length-days.length;
    dividirEmLotes(days,400).reduce(function(p,part){
      return p.then(function(){
        var b=db.batch();
        part.forEach(function(k){b.set(referenciaDoRegistro(k),x.days[k])});
        return aguardarConfirmacao(b.commit());
      });
    },Promise.resolve()).then(function(){
      delete legacy.users[key];salvarRegistrosAntigosNoCelular();
      mostrarAviso(days.length+(days.length===1?' dia enviado':' dias enviados')+(skipped?' ('+skipped+' já existiam)':''));
      renderizarImportacao();
    }).catch(mostrarErroAoSalvar);
  }
  elemento('importLater').addEventListener('click',function(){gravarArmazenamentoLocal(DISMISS_KEY,'1');importForce=false;renderizarImportacao()});
  elemento('miImport').addEventListener('click',function(){fecharMenu();importForce=true;renderizarImportacao()});

  /* menu dos três pontinhos */
  function fecharMenu(){elemento('menu').hidden=true;elemento('menuBtn').setAttribute('aria-expanded','false');restaurarBotaoApagarTodos()}
  elemento('menuBtn').addEventListener('click',function(e){
    e.stopPropagation();
    var open=elemento('menu').hidden;
    elemento('menu').hidden=!open;
    elemento('menuBtn').setAttribute('aria-expanded',String(open));
    if(!open)restaurarBotaoApagarTodos();
  });
  document.addEventListener('click',function(e){
    if(!elemento('menu').hidden&&!elemento('menu').contains(e.target))fecharMenu();
  });
  document.addEventListener('keydown',function(e){
    if(e.key==='Escape'){fecharMenu();elemento('exportModal').hidden=true}
  });
  elemento('miOut').addEventListener('click',function(){fecharMenu();auth.signOut()});
  elemento('miPin').addEventListener('click',function(){
    fecharMenu();
    if(!me)return;
    auth.sendPasswordResetEmail(me.email).then(function(){
      mostrarAviso('Enviamos um link para '+me.email+' para criar um novo PIN.');
    }).catch(function(err){mostrarAviso(mensagemDeAutenticacao(err))});
  });
  var wipeArmed=false,wipeTimer=null;
  function restaurarBotaoApagarTodos(){wipeArmed=false;clearTimeout(wipeTimer);elemento('miWipe').textContent='Apagar todos os meus registros'}
  elemento('miWipe').addEventListener('click',function(e){
    e.stopPropagation();
    if(!wipeArmed){
      wipeArmed=true;elemento('miWipe').textContent='Toque de novo para confirmar';
      wipeTimer=setTimeout(restaurarBotaoApagarTodos,4000);return;
    }
    if(!podeSalvar())return;
    var keys=Object.keys(records);
    dividirEmLotes(keys,400).reduce(function(p,part){
      return p.then(function(){
        var b=db.batch();part.forEach(function(k){b.delete(referenciaDoRegistro(k))});
        return aguardarConfirmacao(b.commit());
      });
    },Promise.resolve()).then(function(){
      fecharMenu();mostrarAviso('Registros apagados');carregarFormulario(elemento('mDate').value||chaveDaData(new Date()));
    }).catch(function(err){fecharMenu();mostrarErroAoSalvar(err)});
  });

  /* exportar para Excel */
  function obterDatasParaExportacao(){
    var from=elemento('exFrom').value,to=elemento('exTo').value;
    return Object.keys(records).filter(function(k){
      return (!from||k>=from)&&(!to||k<=to);
    }).sort();
  }
  function atualizarResumoExportacao(){
    var n=obterDatasParaExportacao().length;
    elemento('exInfo').textContent=n?(n+(n===1?' dia com registro no período.':' dias com registro no período.')):'Nenhum dia com registro nesse período.';
  }
  elemento('miExport').addEventListener('click',function(){
    fecharMenu();
    var now=new Date();
    elemento('exFrom').value=now.getFullYear()+'-'+pad(now.getMonth()+1)+'-01';
    elemento('exTo').value=chaveDaData(now);
    atualizarResumoExportacao();
    elemento('exportModal').hidden=false;
  });
  elemento('exFrom').addEventListener('change',atualizarResumoExportacao);
  elemento('exTo').addEventListener('change',atualizarResumoExportacao);
  elemento('exCancel').addEventListener('click',function(){elemento('exportModal').hidden=true});
  elemento('exportModal').addEventListener('click',function(e){if(e.target===elemento('exportModal'))elemento('exportModal').hidden=true});
  elemento('exGo').addEventListener('click',function(){
    var keys=obterDatasParaExportacao();
    if(!keys.length){mostrarAviso('Nenhum registro nesse período');return}
    if(!window.XLSX){mostrarAviso('Não foi possível carregar o gerador de Excel');return}
    var aoa=[['Data','Dia da semana','Chegada','Saída almoço','Retorno','Fim do dia','Total trabalhado']];
    var sum=0;
    keys.forEach(function(k){
      var r=records[k],t=calcularTotal(r);
      var cell=(t!==null&&t>=0)?{t:'n',v:t/1440,z:'[h]:mm'}:'';
      if(t!==null&&t>=0)sum+=t;
      aoa.push([dataBrasileira(k),DIAS_DA_SEMANA[dataDaChave(k).getDay()],r.in||'',r.lunch||'',r.back||'',r.out||'',cell]);
    });
    aoa.push([]);
    aoa.push(['Total do período','','','','','',{t:'n',v:sum/1440,z:'[h]:mm'}]);
    var ws=XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols']=[{wch:12},{wch:14},{wch:10},{wch:13},{wch:10},{wch:11},{wch:16}];
    var wb=XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb,ws,'Ponto');
    var out=XLSX.write(wb,{bookType:'xlsx',type:'array'});
    var safe=me.name.replace(/[^\p{L}\p{N} _.-]/gu,'').trim().replace(/\s+/g,'-')||'ponto';
    var name='ponto-'+safe+'-'+keys[0]+'_a_'+keys[keys.length-1]+'.xlsx';
    try{
      var blob=new Blob([new Uint8Array(out)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
      var url=URL.createObjectURL(blob);
      var a=document.createElement('a');a.href=url;a.download=name;
      document.body.appendChild(a);a.click();
      setTimeout(function(){URL.revokeObjectURL(url);a.remove()},1500);
      elemento('exportModal').hidden=true;mostrarAviso('Arquivo gerado');
    }catch(err){mostrarAviso('Não foi possível salvar o arquivo')}
  });

  if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){})})}
})();
