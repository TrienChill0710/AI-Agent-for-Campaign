import { useCallback, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { GripVertical, Search } from 'lucide-react';
import { I18nProvider } from 'react-aria-components';
import { useScenarioPlayer } from '../components/fiora-chat/compose/useScenarioPlayer';
import { MIToastRegion } from '../components/system/Toast/Toast';
import '../app/globals.css';
import '../components/fiora-chat/fioraTokens.css';
import artwork from './assets/artwork.png';
import plus from './assets/circle-plus.svg';
import chevron from './assets/chevron-down.svg';
import close from './assets/x.svg';
import layers from './assets/layers-2.svg';
import activeLayers from './assets/layers-2-active.svg';
import notes from './assets/empty-option.svg';
import eye from './assets/eye.svg';
import './campaign.css';
import { FioraSidebar } from './FioraSidebar';
import { OptionField } from './OptionProposal';
import { initialValue, nameOption, options, type CampaignOption, type OptionId } from './options';
import { conditionVisible, mergeConditions, type ConditionDraft, type ConditionRule } from './conditions';

const pages = ['Front page', 'Back page', 'Back page'];

function CampaignSettings() {
  const player = useScenarioPlayer();
  const [modal, setModal] = useState(true);
  const [buyer, setBuyer] = useState(false);
  const [menu, setMenu] = useState<'option' | 'add'>('option');
  const [page, setPage] = useState(0);
  const [sections, setSections] = useState([true, true]);
  const [search, setSearch] = useState(false);
  const [query, setQuery] = useState('');
  const [saved, setSaved] = useState<OptionId[]>([]);
  const [settings, setSettings] = useState<Partial<Record<OptionId, CampaignOption>>>({});
  const [values, setValues] = useState<Partial<Record<OptionId, string>>>({});
  const [rules, setRules] = useState<ConditionRule[]>([]);
  const [artworkTrial, setArtworkTrial] = useState<{ layer: string; value: string } | null>(null);
  const savedOptions = saved.flatMap((id) => settings[id] ?? options.filter((option) => option.id === id));
  const effectiveValues = Object.fromEntries(savedOptions.map((option) =>
    [option.id, values[option.id] ?? initialValue(option)]));
  const shownOptions = page === 0 ? savedOptions.filter(({ id }) =>
    !buyer || conditionVisible(id, rules, effectiveValues)) : [];

  const openFrontPage = useCallback(() => {
    setBuyer(false);
    setPage(0);
    setMenu('option');
    setArtworkTrial(null);
  }, []);

  const addOption = useCallback((id: OptionId) => {
    setSaved((current) => current.includes(id) ? current : [...current, id]);
    setArtworkTrial(null);
    setBuyer(false);
    setPage(0);
    setMenu('option');
    setSections((current) => [true, ...current.slice(1)]);
  }, []);

  const applyConditions = useCallback((draft: ConditionDraft) => {
    setRules((current) => mergeConditions(current, draft));
    if (draft.remove) {
      const removed = draft.remove;
      setSaved((current) => current.filter((id) => id !== removed));
      setSettings((current) => ({ ...current, [removed]: undefined }));
      setValues((current) => ({ ...current, [removed]: undefined }));
    }
    openFrontPage();
  }, [openFrontPage]);

  const saveOption = useCallback((option: CampaignOption) => {
    setSettings((current) => ({ ...current, [option.id]: option }));
    setValues((current) => ({ ...current, [option.id]: undefined }));
    openFrontPage();
  }, [openFrontPage]);

  const loadConditionOptions = useCallback((ids: OptionId[]) => {
    setSaved((current) => [...new Set([...current, ...options.filter(({ id }) => ids.includes(id)).map(({ id }) => id)])]);
    setSections((current) => [true, ...current.slice(1)]);
    openFrontPage();
  }, [openFrontPage]);

  function showArtworkTrial(option: CampaignOption, value: string) {
    setArtworkTrial(value.trim() ? { layer: option.layer, value } : null);
  }

  function tryOption(option: CampaignOption, value: string) {
    openFrontPage();
    showArtworkTrial(option, value);
  }

  function openBuyerPreview() {
    setValues({});
    setArtworkTrial(null);
    setBuyer(true);
    setPage(0);
  }

  function resetDemo() {
    player.reset();
    setSaved([]);
    setSettings({});
    setRules([]);
    setValues({});
    setSections([true, true]);
    setSearch(false);
    setQuery('');
    openFrontPage();
  }

  function openAdd(index: number) {
    setPage(index);
    setMenu('add');
  }

  return (
    <main className="campaign-stage">
      <div className="campaign-overview" inert={modal}>
        <header><h1>Campaign #1</h1></header>
        <div className="campaign-steps">
          <p>Step 1</p><strong>Add artwork</strong>
          <p>Step 2</p><strong>Link Shopify product</strong>
          <p>Step 3</p><strong>Setup option sets</strong>
          <button className="outline-button" onClick={() => setModal(true)}>Open option sets</button>
        </div>
      </div>
      <div className="campaign-overlay" hidden={!modal}>
        <div className="campaign-modal" role="dialog" aria-modal="true" aria-labelledby="campaign-title">
          <header className="modal-heading">
            <h1 id="campaign-title">Create option sets</h1>
            <div className="mode-tabs" role="group" aria-label="Editor view">
              <button aria-pressed={!buyer} onClick={() => setBuyer(false)}>Setup</button>
              <button aria-pressed={buyer} onClick={() => { if (!buyer) openBuyerPreview(); }}>Preview as buyer</button>
            </div>
            <div className="header-actions">
              <button className="icon-button" aria-label="Close" onClick={() => setModal(false)}>
                <img src={close} alt="" />
              </button>
            </div>
          </header>
          <div className="campaign-body">
            {!buyer && (
              <aside className="option-manager" aria-label="Manage options">
                <nav className="option-rail" aria-label="Option tools">
                  <button aria-pressed={menu === 'option'} onClick={() => setMenu('option')}>
                    <span><img src={menu === 'option' ? activeLayers : layers} alt="" /></span>Option
                  </button>
                  <button aria-pressed={menu === 'add'} onClick={() => setMenu('add')}>
                    <span><img src={plus} alt="" /></span>Add
                  </button>
                </nav>
                <div className="manager-main">
                  <header className="manager-heading">
                    {search && menu === 'option'
                      ? <input aria-label="Find options" placeholder="Find options..." autoFocus
                          value={query} onChange={(event) => setQuery(event.target.value)} />
                      : <h2>{menu === 'add' ? 'Add' : 'Option'}</h2>}
                    {menu === 'option' && <button className="icon-button" aria-label="Search options"
                      onClick={() => { setSearch(!search); setQuery(''); }}><Search size={16} /></button>}
                  </header>
                  {menu === 'add' ? (
                    <div className="manual-add">
                      <h3>From design element</h3>
                      <button className="outline-button" disabled={saved.includes(nameOption.id) || page !== 0}
                        onClick={() => addOption(nameOption.id)}>
                        {saved.includes(nameOption.id) ? 'Baby’s Name added' : 'Add Baby’s Name'}
                      </button>
                    </div>
                  ) : sections.map((expanded, index) => (
                    <section key={index}>
                      <button className="page-section-title" aria-expanded={expanded}
                        onClick={() => setSections((current) =>
                          current.map((value, position) => position === index ? !value : value))}>
                        <img src={chevron} alt="" className={expanded ? 'expanded' : undefined} />
                        <img src={artwork} alt="" className="page-thumb" />
                        <span>Front page</span><GripVertical size={14} />
                      </button>
                      {expanded && (index === 0 && savedOptions.length > 0
                        ? savedOptions.filter(({ label }) => label.toLowerCase().includes(query.toLowerCase()))
                            .map(({ id, label }) => (
                              <button key={id} className="option-row"
                                onClick={() => setPage(0)}>{label}</button>
                            ))
                        : !query && <div className="empty-option">
                            <img src={notes} alt="" />
                            <div><h3>No options yet</h3><p>Add or create your first option to get started.</p></div>
                            <button className="outline-button" onClick={() => openAdd(index)}>Add option</button>
                          </div>)}
                    </section>
                  ))}
                </div>
              </aside>
            )}
            <section className="campaign-preview" aria-label="Artwork and option preview">
              <div className="page-tabs" role="group" aria-label="Artwork pages">
                {pages.map((label, index) => (
                  <button key={index} aria-pressed={page === index} onClick={() => setPage(index)}>
                    <img src={artwork} alt="" className="page-thumb" />{label}
                  </button>
                ))}
              </div>
              <div className="preview-content">
                <figure className="artwork-frame">
                  <img src={artwork} alt="The Year I Became a Godmother ornament" />
                  {page === 0 && artworkTrial && <figcaption className="gender-artwork-preview">
                    {artworkTrial.layer} · {artworkTrial.value}
                  </figcaption>}
                </figure>
                <div className="preview-options">
                  {shownOptions.length > 0 ? (
                    <div className="campaign-option-fields">
                      {shownOptions.map((option) => (
                        <div className="gender-field" key={option.id}>
                          {option.kind === 'swatch' && <h3>{option.label}{option.required !== false && <span className="required-mark"> *</span>}</h3>}
                          <OptionField option={option} value={values[option.id] ?? initialValue(option)} onChange={(value) => {
                            setValues((current) => ({ ...current, [option.id]: value }));
                            showArtworkTrial(option, value);
                          }} />
                          {option.kind === 'swatch' && option.help && <p className="gender-option-help">{option.help}</p>}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <>
                      <div className="skeleton-list" aria-hidden="true">
                        {Array.from({ length: 6 }, (_, index) => (
                          <div key={index}><span /><span /></div>
                        ))}
                      </div>
                      <div className="preview-empty">
                        <img src={eye} alt="" />
                        <p>Add your first option set to begin personalize the product</p>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </section>
            <FioraSidebar player={player} saved={saved} onAdd={addOption} onReview={openFrontPage}
              settings={settings} onSaveOption={saveOption} rules={rules}
              onTry={tryOption} onCancel={() => setArtworkTrial(null)}
              onBuyerPreview={openBuyerPreview} onReset={resetDemo}
              onApplyConditions={applyConditions} onLoadConditionOptions={loadConditionOptions} />
          </div>
        </div>
      </div>
      <MIToastRegion />
    </main>
  );
}

const root = document.getElementById('root');
if (!root) throw new Error('Missing campaign root');
createRoot(root).render(<I18nProvider locale="en-US"><CampaignSettings /></I18nProvider>);
