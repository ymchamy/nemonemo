window.addEvent('domready', function(){

            var WBMcorsiext = WBMcorsiext || {};
            WBMcorsiext.apricorso = function (mypage, w, h) {
               var scroll = 'yes';
                var winl = (screen.width - w) / 2;
                var wint = (screen.height - h) / 2;
                winprops = 'height='+h+',width='+w+',top='+wint+',left='+winl+',scrollbars='+scroll;
                win = window.open(mypage, '', winprops)
                if (parseInt(navigator.appVersion) >= 4) { win.window.focus(); }
            };
                if ( typeOf($('catalogo')) == 'element' )
                {
                    WBMcorsiext.aprilink = $('catalogo').getElements('a.corsoext');
                    WBMcorsiext.popup = function (e)
                    {
                        e.preventDefault();
                        var temp = this.getProperty('href');
                        WBMcorsiext.apricorso(temp, 975, 550);
                    };
                    for (var i = 0, l = WBMcorsiext.aprilink.length; i < l; i++)
                    {
                        WBMcorsiext.aprilink[i].addEvent('click', WBMcorsiext.popup);
                    }
                }
        });                function inviaform(id_evento,id_calendario,multi,pagamento,tipo)
                {
                    var mess = "";
                    if (tipo == 'E' && 0 === 1)
                    {
                        mess="";
                    }
                    else if (!pagamento)
                    {
                        mess="Confermi l\'iscrizione al corso?";
                        if (multi) mess="ATTENZIONE! se confermi, verrai iscritto a tutte le date previste dal calendario del corso.";
                    }
                    else
                    {
                        mess="";
                        if (multi) mess="";
                    }
                    if (!confirm(mess)) return;
                    document.getElementById('input_idevento').value = id_evento;
                    document.getElementById('input_idcalendario').value = id_calendario;
                    document.getElementById('gestIscrizione').submit();
                };

                function aprilinkext(linkext,multiext)
                {
                    var messext="";
                    if (multiext) messext="";
                    if (!confirm(messext))
                    {
                        return;
                    }
                    else
                    {
                        var w = 800;
                        var h = 500;
                        var scroll = 'yes';
                        var winl = (screen.width - w) / 2;
                        var wint = (screen.height - h) / 2;
                        winprops = 'height='+h+',width='+w+',top='+wint+',left='+winl+',scrollbars='+scroll+',resizable'
                        win = window.open(linkext, 'IsiFormazione', winprops)
                        if (parseInt(navigator.appVersion) >= 4) { win.window.focus(); }
                    }
                };
    
	
		window.addEvent('domready', function()
		{
		if($('ricerca_avvia_mod') != null){
		$('ricerca_avvia_mod').addEvent('click', function() { document.cercaAlboMod.submit(); });
	}
	})
	
window.addEvent('domready', function(){
        
    var nomeLocale = 'rssfeed_contenitore_37';
    var wbm = {};
    var stato = 'toBottom';
    wbm.ritorna = function() {
        if (stato == 'toBottom') this.toTop();
            else this.toBottom();
	};
    wbm.esegui = function( quale ) {
        wbm.rss_scroll = undefined;
	wbm.rss_scroll = new Fx.Scroll($(quale),{
            duration: 15000,
            transition: 'linear',
            wheelStops: true,
            onComplete: function() {
                wbm.esegui( quale );
            }
	});
	if (stato == 'toBottom') {
            wbm.rss_scroll.setOptions({duration: 50000});
            stato = 'toTop';
            wbm.ritorna.delay(2500, wbm.rss_scroll);
	}
	else if (stato == 'toTop') {
            wbm.rss_scroll.setOptions({duration: 300});
            stato = 'toBottom';
            wbm.ritorna.delay(2500, wbm.rss_scroll);
	}
    }
    var checkMod = $(nomeLocale);
    if( checkMod !== null )
    {
        checkMod.addEvent('mouseenter',function(event) {
            event.stop();
            wbm.rss_scroll.pause();
        });
        checkMod.addEvent('mouseleave',function(event) {
            event.stop();
            wbm.rss_scroll.resume();
        });
        wbm.esegui(nomeLocale);
    }
});
        document.addEventListener('DOMContentLoaded',function() {
            WBM.wbmimgcicla.initSwiper('#wbmimgcicla-23', {"altezza":350,"larghezza":1170,"imageFit":"cover","imageAlign":"center","timeout":4000,"speed":1000,"autoPlay":true,"slidesPerView":1,"spaceBetween":0,"loop":true,"effect":"fade","direction":"horizontal","pauseOnMouseEnter":false,"pagination":false,"paginationType":"bullets","paginationPosition":"normal","paginationClickable":false,"navigation":false,"navigationHover":false,"navigationSize":30,"navigationPosition":"inside","allowTouchMove":false,"idSelector":"wbmimgcicla-23","textType":"caption","ridAltezza":true,"templateName":"slide","textModeType":"textarea","imagePosition":"background","seText":true,"textParams":[],"text":[]});
        });
window.addEvent('domready', function(){
	var orologio = new WBM.orologio('arm-orario','arm-data');
                var mobNomeTagClasse = 'button.'+'navbar-toggle';
        var mobPulsMenuToggle = $$(mobNomeTagClasse);
	var mobPulsFx = null;
        var mobDivTarget = null;
	if (mobPulsMenuToggle.length == 1)
        {
            mobPulsMenuToggle = mobPulsMenuToggle[0];
            if (mobPulsMenuToggle.getStyle('display') == 'none')
            {
            }
            else
            {
                mobIdentif = mobPulsMenuToggle.get('wbm-target');
                mobDivTarget = $$('[class*="'+mobIdentif+'"]');
                if (mobDivTarget.length == 1)
                {
                    mobDivTarget = mobDivTarget[0];
                    mobPulsFx = new Fx.Slide(mobDivTarget, {
                        duration: 500,
                        transition: Fx.Transitions.Pow.easeOut
                    });
                    mobPulsFx.hide();
                }
            }
	}
	if (mobPulsFx != null)
	{
            mobPulsMenuToggle.addEvent('click',function(evento) {
                mobPulsFx.toggle();
            });
	}
        
});
	
        window.addEvent('domready', function() {
            if($('arm-searchlink') != null) {
                if( typeof $('arm-searchlink').addEvent == 'function' ) {
                    $('arm-searchlink').addEvent('click', function() { document.armsearch.submit(); });
                }
            }
        });
	
        
        function accettaCookie()
        {
            var aj = new Request.JSON(
            {
                url: 'index.php',
                method: 'POST',
                data: {
                    accettoicookie: true
                    }

            });
            aj.send();
            $('arm-box-accettacookie').destroy();
        }