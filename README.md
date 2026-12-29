# 3D catalogue of engines and cars

**Take a car apart in the browser.** Turn the model, slide it into an exploded view, take off layer after layer in the order a mechanic
would, tap any part and read what it is, how many there are, its part number and its torque.

**Open it:** https://nightlightmare.github.io/3d-catalogue/

![Mitsubishi Pajero IV 2011, exploded](docs/cover.jpg)

- Works on a phone and on a computer. No account, no ads, no tracking.
- English and Russian.
- **No invented values.** A number or a torque without a source is not shown: the card says "no data". What comes from another version is marked as not confirmed.
- The models are our own geometry, drawn after workshop drawings. Where a size was not known it is an estimate, and the card says so.

## What is in it

Tap a picture to open the model.

### Engines

| | |
|:---:|:---:|
| [![Mitsubishi 6G75, taken apart](docs/gif/6g75.gif)](https://nightlightmare.github.io/3d-catalogue/#/engine/mitsubishi/6g75/pajero4)<br>**[Mitsubishi 6G75](https://nightlightmare.github.io/3d-catalogue/#/engine/mitsubishi/6g75/pajero4)**<br>3.8 V6 MIVEC, Pajero IV 2011 | [![Mitsubishi 4M41, taken apart](docs/gif/4m41.gif)](https://nightlightmare.github.io/3d-catalogue/#/engine/mitsubishi/4m41/pajero4)<br>**[Mitsubishi 4M41](https://nightlightmare.github.io/3d-catalogue/#/engine/mitsubishi/4m41/pajero4)**<br>3.2 DI-D, Pajero IV 2012 |
| [![Toyota 1GR-FE, taken apart](docs/gif/1gr-fe.gif)](https://nightlightmare.github.io/3d-catalogue/#/engine/toyota/1gr-fe/prado120)<br>**[Toyota 1GR-FE](https://nightlightmare.github.io/3d-catalogue/#/engine/toyota/1gr-fe/prado120)**<br>4.0 V6 VVT-i, Land Cruiser Prado 120 | [![Toyota 2UZ-FE, taken apart](docs/gif/2uz-fe.gif)](https://nightlightmare.github.io/3d-catalogue/#/engine/toyota/2uz-fe/lc100)<br>**[Toyota 2UZ-FE](https://nightlightmare.github.io/3d-catalogue/#/engine/toyota/2uz-fe/lc100)**<br>4.7 V8 VVT-i, Land Cruiser 100 |

### Gearboxes

| | |
|:---:|:---:|
| [![Mitsubishi V5A5A, taken apart](docs/gif/v5a5a.gif)](https://nightlightmare.github.io/3d-catalogue/#/gearbox/mitsubishi/v5a5a/pajero4)<br>**[Mitsubishi V5A5A](https://nightlightmare.github.io/3d-catalogue/#/gearbox/mitsubishi/v5a5a/pajero4)**<br>5-speed automatic with the Super Select II transfer, Pajero IV 2011 | [![Mitsubishi V5AWF, taken apart](docs/gif/v5awf.gif)](https://nightlightmare.github.io/3d-catalogue/#/gearbox/mitsubishi/v5awf/pajero4)<br>**[Mitsubishi V5AWF](https://nightlightmare.github.io/3d-catalogue/#/gearbox/mitsubishi/v5awf/pajero4)**<br>5-speed automatic with the Super Select II transfer, Pajero IV 2012 |

### By vehicle

| Vehicle | Entries |
|---|---|
| Mitsubishi Pajero IV 2011, long, V97W | the whole car, engine 6G75 3.8 V6 MIVEC, automatic gearbox V5A5A with the Super Select II transfer, body, chassis |
| Mitsubishi Pajero IV 2012, long, V98W | the whole car, engine 4M41 3.2 DI-D, automatic gearbox V5AWF with the Super Select II transfer, body, chassis |
| Toyota Land Cruiser Prado 120, 2003–2009 | engine 1GR-FE 4.0 V6 VVT-i |
| Toyota Land Cruiser 100, 2005–2007 | engine 2UZ-FE 4.7 V8 VVT-i |

## Ask for an engine, a gearbox or a car

[Request an engine](https://github.com/nightlightmare/3d-catalogue/issues/new?template=engine-request.yml) ·
[Request a gearbox](https://github.com/nightlightmare/3d-catalogue/issues/new?template=gearbox-request.yml) ·
[Request a vehicle](https://github.com/nightlightmare/3d-catalogue/issues/new?template=vehicle-request.yml) ·
[Report wrong data](https://github.com/nightlightmare/3d-catalogue/issues/new?template=wrong-data.yml) ·
[Report a bug](https://github.com/nightlightmare/3d-catalogue/issues/new?template=bug.yml)

Put a thumbs-up on a request you want too: the votes help to choose what comes next. Please do not attach manuals, scans or drawings from
them; your own photos are welcome.

## Before you tighten a bolt

This is an unofficial project, not connected with any manufacturer. Check every torque against the manual for your car. The data comes
without any warranty.

## Run it yourself

```sh
pnpm install
pnpm dev
```

Node 24 and pnpm. The data of every entry lies in `catalogue/`, its shape in `schema/catalogue.schema.json`, what is equal for all entries in `schema/contract.json`; `pnpm check:catalogue` checks both.

## Support

The catalogue is free. If it helped you, there is a [page to say thanks](https://nightlightmare.github.io/3d-catalogue/#/support). It is thanks and
not an order: it does not change the queue.

## Licences

- Code: [MIT](LICENSE)
- Models and catalogue data (`catalogue/`): [CC BY-SA 4.0](LICENSE-CATALOGUE.md)

Names and trade marks belong to their owners and are used only to say what a part fits.
