import streamDeck from '@elgato/streamdeck';
import { AddTo } from './actions/add-to';
import { AlbumArt } from './actions/album-art';
import { Like, Next, PlayPause, Previous, Shuffle } from './actions/playback';
import { PlayPlaylist } from './actions/playlist';
import { QueueList } from './actions/queue';
import { Repeat } from './actions/repeat';
import { Mute, VolumeDown, VolumeUp } from './actions/volume';
import { LyricsDial } from './dials/lyrics';
import { PlaybackDial } from './dials/playback';
import { PlaylistDial } from './dials/playlists';
import { QueueDial } from './dials/queue';
import { VolumeDial } from './dials/volume';
import { setUp } from './setup';

streamDeck.logger.setLevel('info');

streamDeck.actions.registerAction(new PlayPause());
streamDeck.actions.registerAction(new Next());
streamDeck.actions.registerAction(new Previous());
streamDeck.actions.registerAction(new Shuffle());
streamDeck.actions.registerAction(new Repeat());
streamDeck.actions.registerAction(new Like());
streamDeck.actions.registerAction(new VolumeUp());
streamDeck.actions.registerAction(new VolumeDown());
streamDeck.actions.registerAction(new Mute());
streamDeck.actions.registerAction(new AlbumArt());
streamDeck.actions.registerAction(new QueueList());
streamDeck.actions.registerAction(new PlayPlaylist());
streamDeck.actions.registerAction(new AddTo());
streamDeck.actions.registerAction(new LyricsDial());
streamDeck.actions.registerAction(new QueueDial());
streamDeck.actions.registerAction(new PlaybackDial());
streamDeck.actions.registerAction(new PlaylistDial());
streamDeck.actions.registerAction(new VolumeDial());

await streamDeck.connect();
await setUp();
