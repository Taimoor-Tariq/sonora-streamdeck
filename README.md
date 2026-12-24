<div align="center">

<img src="com.taimoor.sonora.sdPlugin/imgs/plugin/plugin-icon.png" width="96" alt="">

# Sonora for Stream Deck

Control the [Sonora](https://sonorahq.org) music app from your Elgato Stream Deck.

</div>

![Keys for playback, volume, album art, the queue and playlists](docs/keys.png)

![Stream Deck + dials for lyrics, the queue, playback, playlists and volume](docs/dials.png)

- **Live keys.** Album art, play state, likes, shuffle, repeat and volume follow what happens in Sonora.
- **Made for the Stream Deck +.** Scroll through lyrics, the queue and your playlists with the dials.
- **Works with your music service.** It controls the Sonora app on your computer, so there is nothing to sign in to.

## Requirements

- Windows 10 or later
- [Stream Deck](https://www.elgato.com/downloads) 7.1 or later
- [Sonora](https://sonorahq.org), open while you use the plugin

The dials need a Stream Deck +. Everything else works on any Stream Deck with keys.

## Install

1. Download `com.taimoor.sonora.streamDeckPlugin` from the [latest release](../../releases/latest).
2. Double-click it and confirm in Stream Deck.
3. Drag actions from the **Sonora** category onto your keys and dials.

### If a key says "Set up"

The plugin talks to Sonora through its command line, `sonora.exe`. It looks for that on your `PATH` and in Sonora's default install folder. When it isn't in either, select any Sonora key in the Stream Deck app and press **Locate...** in its settings to point to the file. You only have to do this once.

## Keys

| Key                 | What it does                                                                                                   |
| ------------------- | -------------------------------------------------------------------------------------------------------------- |
| **Play / Pause**    | Plays or pauses.                                                                                               |
| **Next**            | Skips to the next song.                                                                                        |
| **Previous**        | Restarts the song, or goes to the previous one during its first seconds.                                       |
| **Shuffle**         | Turns shuffle on or off. Green while on.                                                                       |
| **Repeat**          | Goes through off, repeat all and repeat one, or turns just one of those on and off.                            |
| **Like**            | Likes or unlikes the current song.                                                                             |
| **Volume Up**       | Raises the volume by an amount you choose.                                                                     |
| **Volume Down**     | Lowers the volume by an amount you choose.                                                                     |
| **Mute**            | Mutes or unmutes, and shows the volume.                                                                        |
| **Album Art**       | Shows the album art. Press to play or pause.                                                                   |
| **Queue**           | Lists the current song and the next three.                                                                     |
| **Play Playlist**   | Plays a playlist you choose.                                                                                   |
| **Add to**          | Adds the current song to a playlist you choose, out of the ones you own.                                       |
| **Switch Provider** | Switches to a music provider you choose, such as Spotify or YouTube Music. Has a checkmark while it is in use. |

## Dials

Touching the screen does the same as pressing the dial, except for Playback, where you set them separately.

| Dial         | Turn                                        | Press                                                         |
| ------------ | ------------------------------------------- | ------------------------------------------------------------- |
| **Lyrics**   | Scrolls through the lyrics.                 | Plays from the selected line.                                 |
| **Queue**    | Selects a song, upcoming or already played. | Skips to that song. Plays or pauses if it is the current one. |
| **Playback** | Seeks, changes the volume, or changes song. | Plays or pauses, likes, or mutes.                             |
| **Playlist** | Selects a playlist.                         | Plays that playlist.                                          |
| **Provider** | Selects one of your providers.              | Switches to that provider.                                    |
| **Volume**   | Changes the volume by an amount you choose. | Mutes or unmutes.                                             |

Some lyrics come without timestamps. Those can be scrolled, but don't follow the song or play from a line.

## Providers

**Switch Provider** and **Provider** offer the providers you have connected in Sonora. Connect more in Sonora's settings.

Switching stops the current song and closes its queue, because Sonora signs in to the other provider.

## Troubleshooting

- **Keys are dimmed, or dials say "Sonora is closed".** Open Sonora. The plugin reconnects within a few seconds.
- **A key shows a warning triangle.** Sonora refused the command. The reason is in the newest file in `%APPDATA%\Elgato\StreamDeck\Plugins\com.taimoor.sonora.sdPlugin\logs`.
- **A playlist is missing from the dropdown.** Press the refresh button beside it. **Add to** only lists playlists you own.

## Development

You need [Node.js](https://nodejs.org) 24 or later.

```sh
npm install
npm run build
npm run link
```

`link` makes Stream Deck use the plugin straight from this folder. Uninstall the released version first if you have it.

| Command            | What it does                                      |
| ------------------ | ------------------------------------------------- |
| `npm run watch`    | Rebuilds and restarts the plugin on every change. |
| `npm run validate` | Checks the manifest and layouts.                  |
| `npm run icons`    | Regenerates the images from `src/icons.ts`.       |
| `npm run format`   | Formats the code with Prettier.                   |
| `npm run pack`     | Builds the installer into `dist/`.                |

### How it works

`src/sonora.ts` keeps `sonora watch --position` running to follow playback, and runs a `sonora` command for every press. Keys and dials share a base class in `src/actions/sonora-action.ts` that redraws them on changes. Their images are SVGs drawn in `src/render.ts` and `src/dials/strips.ts`.

| Path                          | Contents                                  |
| ----------------------------- | ----------------------------------------- |
| `src/actions`                 | Keys, and the classes that dials build on |
| `src/dials`                   | Stream Deck + dials                       |
| `src/setup.ts`                | Finding or locating `sonora.exe`          |
| `com.taimoor.sonora.sdPlugin` | Manifest, settings panels and images      |

## Credits

Most icons are from [Lucide](https://lucide.dev) (ISC license). Provider logos are from [Simple Icons](https://simpleicons.org) (CC0) and remain trademarks of their owners. The settings panels use [sdpi-components](https://sdpi-components.dev).

## License

[MIT](LICENSE)
