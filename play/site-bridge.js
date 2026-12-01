/* The original gameplay runs unchanged. Only browser-specific measurement lives here. */
(function(){
 I18N.set('en');
 I18N.locked = true;
 var runs=0,activeSeconds=0,sent30=false,runSeconds=0;
 function event(name,params){if(window.VoidlineAnalytics)VoidlineAnalytics.track(name,params)}
 var start=Game.start;Game.start=function(){start.apply(Game,arguments);runs++;runSeconds=0;event('game_start',{run_number:runs});if(runs>1)event('repeat_run',{run_number:runs})};
 var update=Game.update;Game.update=function(dt){var before=Game.st.mode;if(before==='play'&&!document.hidden){var step=Math.min(.06,Math.max(0,dt));activeSeconds+=step;runSeconds+=step;if(!sent30&&activeSeconds>=30){sent30=true;event('play_30s',{run_number:runs})}}var result=update.apply(Game,arguments);if(before==='play'&&Game.st.mode==='dead')event('game_over',{score:Math.round(Game.st.score),nodes:Game.st.nodesHit,run_seconds:Math.round(runSeconds),death_cause:Game.st.deathCause});document.documentElement.classList.toggle('web-playing',Game.st.mode!=='menu');return result};
 var toMenu=Game.toMenu;Game.toMenu=function(){var result=toMenu.apply(Game,arguments);document.documentElement.classList.remove('web-playing');return result};
 var od=Game.activateOD;Game.activateOD=function(){var before=Game.st.odActive;var result=od.apply(Game,arguments);if(!before&&Game.st.odActive)event('overdrive_used',{run_number:runs});return result};
 event('demo_view');
})();