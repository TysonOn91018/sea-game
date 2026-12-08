(() => {
 const fragment=new URLSearchParams(location.hash.slice(1)),token=fragment.get('fishman');
 let profile=SeaProfile.load();
 try{if(token){profile=SeaProfile.save(SeaProfile.decode(token));sessionStorage.removeItem('sea-game-language-progress');history.replaceState(null,'',location.pathname+location.search);}}
 catch(error){location.replace(new URL('create/?invalid=1',location.href));return;}
 const skip=new URLSearchParams(location.search).get('skipCreate')==='1';
 if(!profile&&!skip){location.replace(new URL('create/',location.href));return;}
 const factory=profile?SeaProfile.factories[profile.factory]:null;
 window.SeaOnboarding={profile,factory};
})();
