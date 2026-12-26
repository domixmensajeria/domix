import {
  img_2016ced8,
  img_57f7058d,
  img_87a3fe6c,
  img_a59af661,
  img_ba504eb2,
  img_c26a806b,
  img_c43c287c,
} from '@domix/assets';
import { panelActions, usePanelStore } from '../lib/panelStore';

import styles from './AdminAvisos.module.css';

const NOTICE_ICONS = [img_ba504eb2, img_57f7058d, img_c26a806b, img_2016ced8, img_87a3fe6c];

export function AdminAvisos() {
  const store = usePanelStore();
  const selectedNotice =
    store.notices.find((n) => n.id === store.selectedNoticeId) ?? store.notices[0]!;

  return (
    <>
      <div className={styles.s1}>
        <div className={styles.s2}>
          <main className={styles.s18}>
            <header className={styles.s19}>
              <h1 className={styles.s20}>Avisos y PIN</h1>
            </header>
            <div className={styles.s22}>
              <section className={styles.s23}>
                {store.notices.map((notice, idx) => {
                  const selected = notice.id === selectedNotice.id;
                  const icon = NOTICE_ICONS[idx % NOTICE_ICONS.length];
                  return (
                    <button
                      key={notice.id}
                      type="button"
                      aria-current={selected ? 'true' : undefined}
                      onClick={() => panelActions.selectNotice(notice.id)}
                      className={selected ? styles.s24 : styles.s29}
                    >
                      <span className={styles.s25}>
                        <img src={icon} alt="" className={styles.s26} />
                      </span>
                      <span className={styles.s15}>
                        <span className={styles.s27}>{notice.title}</span>
                        <span className={styles.s28}>{notice.channel} · Automático</span>
                      </span>
                    </button>
                  );
                })}
              </section>
              <section className={styles.s30}>
                <h2 className={styles.s27}>{selectedNotice.title}</h2>
                <p className={styles.s40}>
                  {selectedNotice.channel} · {selectedNotice.subtitle}
                </p>
                <p className={styles.s39}>{selectedNotice.template}</p>
                <p className={styles.s40}>
                  Los textos de WhatsApp se aprueban en Meta; aquí ves cuáles están activos.
                </p>
              </section>
              <section className={styles.s41}>
                <div className={styles.s42}>
                  <img
                    src={img_a59af661}
                    alt="Vista 3D real de Buenaventura"
                    className={styles.s43}
                  />
                  <span className={styles.s44}>© OpenStreetMap</span>
                </div>
                <div className={styles.s45}>
                  <div className={styles.s46}>12:48</div>
                </div>
                <div className={styles.s47}>
                  <div className={styles.s48}>
                    <div role="img" aria-label="Moto" className={styles.s49}>
                      <img src={img_c43c287c} alt="" className={styles.s50} />
                    </div>
                    <div className={styles.s15}>
                      <div className={styles.s39}>{selectedNotice.title}</div>
                      <div className={styles.s51}>{selectedNotice.template}</div>
                    </div>
                  </div>
                  <div className={styles.s52}>
                    <span className={styles.s53}></span>
                  </div>
                  <div className={styles.s54}>
                    <span className={styles.s55}>Ver en el mapa</span>
                    <span className={styles.s56}>Escribirle</span>
                  </div>
                </div>
                <div className={styles.s57}>Así lo ve el cliente</div>
              </section>
            </div>
          </main>
        </div>
      </div>
    </>
  );
}
