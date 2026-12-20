import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Button from '../../../../poc-main/fiora/src/components/system/Button/Button';
import '../../../../poc-main/fiora/src/styles/tokens.css';
import '../../../../poc-main/fiora/src/styles/fonts.css';
import './preview.css';

const iconFiles = {
  upload: '919ac9c33b8a2b5c.svg',
  close: '41fd3f423905d3b9.svg',
  skeleton: '5fa0cadd5cae1931.svg',
  skeletonSmall: 'dbc659fa78ea414f.svg',
  fileImage: '8dffb0238939604c.svg',
  check: '3dba46de8c9a7b3b.svg',
  back: '114e114febb4f94d.svg',
  checkSecond: '5fc549c031852bf0.svg',
  checks: '4421b805fafbf00b.svg',
  divider: '086c39549b4c82ac.svg',
  dividerShort: 'c33ccdc0886d0aeb.svg',
  dropdown: '588988c0a55720c9.svg',
};

const artworkLayers = [
  ['d639f882c9bd09b4.png', 9, 19.82, -7.95, '800 / 914'],
  ['dfe6736669dc16d4.png', 14.16, 3.44, -8.01, '800 / 914'],
  ['26066c12e81fe765.png', 50.81, 20.58, -2.29, '800 / 585'],
  ['a39291b27271009b.png', 43.79, 9.58, -77.31, '800 / 880'],
  ['8a32f4dc31c6fbc4.png', 65.02, 20.67, -17.35, '100 / 49'],
  ['1f07ec4bce109816.png', 47.23, 13.07, -79.76, '800 / 880'],
  ['9256e368475c0bfc.png', 52.6, 13.7, 77.56, '800 / 880'],
  ['aaf66c36e672234b.png', 49.32, 7.18, 80.24, '800 / 880'],
  ['9256e368475c0bfc.png', 62.33, 3.97, -2.59, '800 / 880'],
  ['aaf66c36e672234b.png', 59.05, -2.55, 0.09, '800 / 880'],
  ['9256e368475c0bfc.png', 62.33, 3.97, -60.21, '800 / 880'],
  ['aaf66c36e672234b.png', 59.05, -2.55, -57.52, '800 / 880'],
  ['9256e368475c0bfc.png', 62.33, 3.97, 54.53, '800 / 880'],
  ['aaf66c36e672234b.png', 59.05, -2.55, 57.21, '800 / 880'],
  ['7a9e33f965075a67.png', 39.04, 40.35, -7.92, '800 / 920'],
  ['2558c373dd750ee5.png', 36.25, 48.07, -8, '800 / 791'],
];

const swatches = [
  ['Red', 'b74aec77a73291c0.png'],
  ['Orange', '15187549ac790827.png'],
  ['Pink', '50a2b93cce1ed9c8.png'],
  ['Light pink', '075a62f2617189bf.png'],
  ['Teal', '106a19f8996718f4.png'],
  ['Flag pattern 1', 'c5f1aed70672646c.png'],
  ['Flag pattern 2', 'c5f1aed70672646c.png'],
  ['Flag pattern 3', 'c5f1aed70672646c.png'],
];

const steps = [
  { title: 'Add artwork', icon: 'check', thumbnail: '057dd0b102ca9035.png' },
  { title: 'Link Shopify product', icon: 'checkSecond', thumbnail: '3f17426d339d71e8.png' },
  { title: 'Setup option sets', icon: 'checks' },
];

function asset(file) {
  return './assets/' + file;
}

function Icon({ name, className }) {
  return <img src={asset(iconFiles[name])} alt="" className={className} />;
}

function CampaignBackdrop({ onOpen, blocked }) {
  return (
    <main className="backdrop" inert={blocked}>
      <header className="campaign-header">
        <Icon name="back" />
        <h2>Campaign #1</h2>
        <span className="draft-label">Save as draft</span>
        <span className="publish-label">Publish campaign</span>
      </header>
      <div className="campaign-body">
        <ol className="steps">
          {steps.map(({ title, icon, thumbnail }, index) => (
            <li key={title}>
              <span className={thumbnail ? 'step-icon' : 'step-icon active-step'}><Icon name={icon} /></span>
              <div className="step-description">
                <span>Step {index + 1}</span>
                <strong>{title}</strong>
                {thumbnail ? (
                  <div className="step-card"><img src={asset(thumbnail)} alt="" /><span>Cat Mom</span></div>
                ) : (
                  <Button variant="fill" size="small" onPress={onOpen}>Start</Button>
                )}
              </div>
            </li>
          ))}
          <Icon name="dividerShort" className="divider divider-short" />
          <Icon name="divider" className="divider divider-long" />
        </ol>
        <section className="background-preview" aria-label="Campaign preview">
          <p>Preview Your Campaign</p>
          <div className="skeleton-layout">
            <div className="skeleton-gallery">
              <div className="skeleton main-skeleton"><Icon name="skeleton" /></div>
              <div className="skeleton-thumbnails">
                {[1, 2, 3, 4].map((number) => (
                  <div className="skeleton" key={number}><Icon name="skeletonSmall" /></div>
                ))}
              </div>
            </div>
            <div className="skeleton-copy" aria-hidden="true">
              <i /><i /><i /><i /><i />
              <div><b /><b /><b /></div>
              <i />
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

function Artwork() {
  return (
    <div className="artwork" role="img" aria-label="Cat Mom artwork with a woman and cats">
      {artworkLayers.map(([file, top, bottom, offset, aspectRatio], index) => (
        <div key={index} className="artwork-layer"
          style={{ top: top + '%', bottom: bottom + '%', left: 'calc(50% + ' + offset + 'px)', aspectRatio }}>
          <img src={asset(file)} alt="" />
        </div>
      ))}
      <img className="artwork-flower" src={asset('5bb4618fbde77afe.png')} alt="" />
    </div>
  );
}

function PhotoField({ readOnly, number }) {
  const [name, setName] = useState('');
  const input = useRef(null);
  const button = useRef(null);

  return (
    <div className="field">
      <span id={'upload-label-' + number}>Upload Image</span>
      <div className="upload-row">
        <button ref={button} type="button" className="upload-control" disabled={readOnly}
          aria-describedby={'upload-label-' + number} onClick={() => input.current.click()}>
          <Icon name="upload" />
          <span>{name || 'Upload photo'}</span>
          <span className="upload-count">({name ? 1 : 0}/1)</span>
        </button>
        {name && (
          <button className="remove-photo" type="button" aria-label={'Remove photo ' + number}
            onClick={() => { input.current.value = ''; setName(''); button.current.focus(); }}>
            <Icon name="close" />
          </button>
        )}
      </div>
      <input ref={input} type="file" accept="image/*" hidden
        onChange={(event) => setName(event.target.files[0]?.name ?? '')} />
    </div>
  );
}

function PreviewFields({ readOnly }) {
  const [currentSwatch, setCurrentSwatch] = useState(null);

  return (
    <div className="fields">
      <label className="field">
        <span>Dropdown</span>
        <div className="select-control">
          <select defaultValue="" disabled={readOnly}>
            <option value="">Placeholder</option>
            {swatches.slice(0, 5).map(([name]) => <option key={name}>{name}</option>)}
          </select>
          <Icon name="dropdown" />
        </div>
      </label>
      <label className="field">
        <span>Text input</span>
        <input type="text" placeholder="Placeholder" readOnly={readOnly} tabIndex={readOnly ? -1 : undefined} />
      </label>
      <fieldset className="field swatch-field">
        <legend>Swatch</legend>
        <div className="swatches">
          {swatches.map(([name, file], index) => (
            <button className="swatch" type="button" key={name} aria-label={name}
              disabled={readOnly} aria-pressed={readOnly ? undefined : currentSwatch === index}
              onClick={() => setCurrentSwatch(index)}>
              <img src={asset(file)} alt="" />
            </button>
          ))}
        </div>
      </fieldset>
      <PhotoField number={1} readOnly={readOnly} />
      <PhotoField number={2} readOnly={readOnly} />
    </div>
  );
}

function App() {
  const [phase, setPhase] = useState('picker');
  const [scenario, setScenario] = useState(1);
  const [fieldsAdded, setFieldsAdded] = useState(false);
  const dialog = useRef(null);
  const blocked = phase !== 'closed';
  const inPicker = phase === 'picker';

  useEffect(() => {
    const modal = dialog.current;
    if (blocked && !modal.open) modal.showModal();
    if (!blocked && modal.open) modal.close();
  }, [blocked]);

  function openPicker() {
    setScenario(1);
    setPhase('picker');
  }

  function startSetup(useScenario) {
    setFieldsAdded(useScenario);
    setPhase('setup');
  }

  return (
    <>
      <CampaignBackdrop onOpen={openPicker} blocked={blocked} />
      <dialog ref={dialog} className="modal" aria-labelledby="modal-title"
        onCancel={(event) => { event.preventDefault(); setPhase('closed'); }}>
        <header className="modal-header">
          <h1 id="modal-title">Create option sets</h1>
          <button type="button" className="icon-button" aria-label="Close" onClick={() => setPhase('closed')}>
            <Icon name="close" />
          </button>
        </header>
        <div className="picker">
          {inPicker ? (
            <aside className="scenarios" aria-labelledby="scenario-heading">
              <p id="scenario-heading">Here are 2 ready-to-use scenarios for you</p>
              <div className="scenario-radios" role="radiogroup" aria-labelledby="scenario-heading">
                {[1, 2].map((number) => (
                  <label key={number}>
                    <input type="radio" name="scenario" checked={scenario === number}
                      onChange={() => setScenario(number)} />
                    <span>Option {number}</span>
                  </label>
                ))}
              </div>
              <div className="scenario-actions">
                <Button variant="fill" color="neutral" size="medium" wrapperClassName="action-wrapper"
                  onPress={() => startSetup(true)}>Use this scenarios</Button>
                <Button variant="outline" color="neutral" size="medium" wrapperClassName="action-wrapper"
                  onPress={() => startSetup(false)}>Start from scratch</Button>
              </div>
            </aside>
          ) : (
            <aside className="scenarios setup" aria-label="Option setup">
              <p>{fieldsAdded ? 'Option ' + scenario : 'Setup option sets'}</p>
              {!fieldsAdded && <Button size="medium" onPress={() => setFieldsAdded(true)}>Add example fields</Button>}
              <Button variant="outline" color="neutral" size="medium" onPress={() => setPhase('picker')}>Back</Button>
            </aside>
          )}
          <section className="layout" aria-label={inPicker ? 'Scenario preview' : 'Option setup preview'}>
            <Artwork />
            {(inPicker || fieldsAdded) ? <PreviewFields key={phase} readOnly={inPicker} /> : (
              <p className="empty-preview"><Icon name="fileImage" /> No options added yet</p>
            )}
          </section>
        </div>
      </dialog>
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
