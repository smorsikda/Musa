import React, { useEffect, useState } from 'react';
import { ActivityIndicator, BackHandler, Pressable, SafeAreaView, StatusBar, Text, View } from 'react-native';
import type { Screen, UIState, Palette } from './src/model';
import type { Song } from './src/songs';
import { UIContext, Artwork } from './src/ui';
import { navigate, previous } from './src/navigation';
import { useMusa } from './src/useMusa';
import { DiscoveryScreen } from './src/screens/DiscoveryScreens';
import { AccountPlayerScreen } from './src/screens/AccountPlayerScreens';

const palettes: { light: Palette; dark: Palette } = {
 light: { bg:'#FDF8F8', surface:'#F9EFF0', wash:'#F7ECEE', ink:'#270F18', muted:'#7A5D65', accent:'#49202D', blush:'#D0A0AA', line:'#E5C9CE' },
 dark: { bg:'#1C0C12', surface:'#2C1621', wash:'#361D28', ink:'#F7ECEE', muted:'#B99AA3', accent:'#A05F70', blush:'#D0A0AA', line:'#492D39' },
};
const tabs: { screen: Screen; label: string; icon: string }[] = [{screen:'home',label:'Inicio',icon:'⌂'},{screen:'search',label:'Buscar',icon:'⌕'},{screen:'favorites',label:'Favoritos',icon:'♡'},{screen:'library',label:'Biblioteca',icon:'▤'},{screen:'profile',label:'Perfil',icon:'♙'}];
const discovery: Screen[] = ['home','search','favorites','library','playlist','artist','album'];
const publicScreens: Screen[] = ['welcome','login','signup'];
const fullScreen: Screen[] = [...publicScreens,'onboarding','nowPlaying','queue'];

export default function App() {
 const musa = useMusa();
 const { user, active, favoriteSongs, results, catalogue, query } = musa;
 const [history,setHistory] = useState<Screen[]>(['home']);
 const [selected,setSelected] = useState<Song | null>(null);
 const top = history[history.length - 1];
 const screen: Screen = user ? (publicScreens.includes(top) ? 'home' : top) : (publicScreens.includes(top) ? top : 'welcome');
 const dark = musa.themeMode === 'dark';
 const colors = dark ? palettes.dark : palettes.light;
 useEffect(() => { const subscription=BackHandler.addEventListener('hardwareBackPress',()=>{if(history.length===1)return false;setHistory(previous);return true;});return()=>subscription.remove(); },[history.length]);
 const go = (next: Screen) => setHistory(old => navigate(old,next));
 const context = screen === 'favorites' ? favoriteSongs : screen === 'playlist' && musa.playlist ? musa.playlist.songs : query.trim() ? results : catalogue;
 const ui: UIState = {
  screen, go, reset: next => setHistory([next]), back: () => setHistory(previous),
  dark, setDark: value => { void musa.changeTheme(value ? 'dark' : 'light'); }, colors,
  user, authBusy: musa.authBusy, authError: musa.authError,
  authenticate: async (mode, input) => { if (await musa.authenticate(mode, input)) setHistory([mode === 'register' ? 'onboarding' : 'home']); },
  logout: async () => { await musa.logout(); setHistory(['welcome']); },
  verification: musa.verification, cancelVerification: musa.cancelVerification, resendVerification: musa.resendVerification,
  verifyEmail: async code => { if (await musa.verifyEmail(code)) setHistory(['onboarding']); },
  authenticateSocial: async (provider, credential) => { if (await musa.authenticateSocial(provider, credential)) setHistory(['home']); },
  playlists: musa.playlists, playlist: musa.playlist, createPlaylist: musa.createPlaylist, addToPlaylist: musa.addToPlaylist, removeFromPlaylist: musa.removeFromPlaylist,
  openPlaylist: id => { void musa.openPlaylist(id); go('playlist'); },
  deletePlaylist: async id => { if (await musa.deletePlaylist(id)) setHistory(previous); },
  songs: catalogue, forYou: musa.forYou, catalogueError: musa.catalogueError,
  query, setQuery: musa.setQuery, results, searching: musa.searching, findSongs: musa.findSongs,
  favorites: favoriteSongs.map(song => song.id), favoriteSongs, like: song => { void musa.like(song); },
  genres: musa.genres, toggleGenre: musa.toggleGenre,
  active, playing: musa.playing, buffering: musa.buffering, position: musa.position, duration: musa.duration,
  play: (song, list) => musa.play(song, list ?? context), togglePlay: musa.toggle, next: musa.next, previous: musa.previous, seek: musa.seek,
  shuffle: musa.shuffle, setShuffle: musa.setShuffle, repeat: musa.repeat, setRepeat: musa.setRepeat,
  queue: musa.queue, setQueue: musa.setQueue,
  selected, select: (song, next) => { setSelected(song); go(next); }, notify: musa.setNotice,
 };
 if (musa.booting) return <SafeAreaView style={{flex:1,backgroundColor:colors.bg,alignItems:'center',justifyContent:'center'}}><StatusBar barStyle={dark?'light-content':'dark-content'} /><ActivityIndicator color={colors.accent} size="large" /></SafeAreaView>;
 return <UIContext.Provider value={ui}><SafeAreaView style={{flex:1,backgroundColor:colors.bg}}><StatusBar barStyle={dark?'light-content':'dark-content'} /><View style={{flex:1}}>{discovery.includes(screen)?<DiscoveryScreen ui={ui}/>:<AccountPlayerScreen ui={ui}/>}</View>{!fullScreen.includes(screen)&&<View style={{backgroundColor:colors.bg,paddingHorizontal:16,paddingTop:10}}>{active&&<View style={{height:64,borderRadius:24,padding:8,backgroundColor:colors.wash,flexDirection:'row',alignItems:'center',gap:12}}><Pressable accessibilityRole="button" accessibilityLabel="Abrir reproductor" onPress={()=>go('nowPlaying')} style={{flex:1,flexDirection:'row',alignItems:'center',gap:12}}><Artwork song={active} size={48} radius={16}/><View style={{flex:1}}><Text numberOfLines={1} style={{color:colors.ink,fontSize:15,fontWeight:'600'}}>{active.title}</Text><Text numberOfLines={1} style={{color:colors.muted,fontSize:13,marginTop:3}}>{active.artist}</Text></View></Pressable><Pressable accessibilityRole="button" accessibilityLabel={musa.playing?'Pausar':'Reproducir'} onPress={ui.togglePlay} style={{width:40,height:40,borderRadius:20,backgroundColor:colors.accent,alignItems:'center',justifyContent:'center'}}><Text style={{color:'#FDF8F8'}}>{musa.playing?'Ⅱ':'▶'}</Text></Pressable></View>}<View style={{height:66,flexDirection:'row',justifyContent:'space-around',alignItems:'center'}}>{tabs.map(tab=><Pressable key={tab.screen} accessibilityRole="tab" accessibilityLabel={tab.label} accessibilityState={{selected:screen===tab.screen}} onPress={()=>go(tab.screen)} style={{width:64,height:56,alignItems:'center',justifyContent:'center',gap:4}}><Text style={{fontSize:27,color:screen===tab.screen?colors.accent:colors.muted}}>{tab.icon}</Text><View style={{width:4,height:4,borderRadius:2,backgroundColor:screen===tab.screen?colors.accent:'transparent'}}/></Pressable>)}</View></View>}{musa.notice!==''&&<Pressable accessibilityRole="alert" onPress={()=>musa.setNotice('')} style={{position:'absolute',left:20,right:20,bottom:160,padding:16,borderRadius:18,backgroundColor:colors.ink}}><Text style={{color:colors.bg}}>{musa.notice}</Text></Pressable>}</SafeAreaView></UIContext.Provider>;
}
