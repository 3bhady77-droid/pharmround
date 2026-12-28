/* 3bhady · PH203 practical — six quizzes, notebook, history, weak spots, review, plan, backup. */
(function () {
    'use strict';
    var LET = ['A', 'B', 'C', 'D'];
    var DATA = (window.PH203 && window.PH203.sections) || [];
    var root = document.getElementById('root');
    var QINDEX = {};
    DATA.forEach(function (s) { s.q.forEach(function (q) { QINDEX[q.id] = { q: q, s: s }; }); });

    function esc(v) {
        return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }
    /* ---------------------------------------------------------------- store */
    var MEM = {};
    function hkey(id) { return 'ph203.hist.' + id + '.v1'; }
    function hist(id) {
        if (MEM[id]) return MEM[id];
        var v = [];
        try { var raw = localStorage.getItem(hkey(id)); if (raw) v = JSON.parse(raw) || []; } catch (e) {}
        MEM[id] = v;
        return v;
    }
    function saveHist(id, list) {
        MEM[id] = list.slice(0, 12);
        try { localStorage.setItem(hkey(id), JSON.stringify(MEM[id])); } catch (e) {}
    }
    function push(id, attempt) {
        saveHist(id, [attempt].concat(hist(id)));
    }
    function upsert(id, attempt) {
        var cur = hist(id);
        var list = (cur[0] && cur[0].at === attempt.at) ? [attempt].concat(cur.slice(1)) : [attempt].concat(cur);
        saveHist(id, list);
    }
    function allHist() { var o = {}; DATA.forEach(function (s) { o[s.id] = hist(s.id); }); return o; }
    function latest() {
        var out = {};
        DATA.forEach(function (s) {
            var list = hist(s.id);
            for (var i = list.length - 1; i >= 0; i--) {
                var a = list[i];
                Object.keys(a.answers || {}).forEach(function (qid) {
                    if (!out[qid]) out[qid] = { picked: a.answers[qid], at: a.at, mode: a.mode, sectionId: s.id };
                });
            }
        });
        return out;
    }
    function fmt(iso) {
        try { return new Date(iso).toLocaleString('ar-EG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }
        catch (e) { return iso; }
    }

    /* ---------------------------------------------------------------- pieces */
    function nav(active) {
        var items = [['#/', 'الأقسام', 'home'], ['#/mistakes', 'دفتر الأخطاء', 'mistakes'], ['#/history', 'سجلي', 'history'],
            ['#/weak', 'نقط الضعف', 'weak'], ['#/review', 'مراجعة مستحقة', 'review'], ['#/plan', 'خطة المذاكرة', 'plan'], ['#/backup', 'نسخة احتياطية', 'backup']];
        return '<nav class="top">' + items.map(function (it) {
            return '<a href="' + it[0] + '" class="' + (active === it[2] ? 'on' : '') + '">' + esc(it[1]) + '</a>';
        }).join('') + '</nav>';
    }
    function head(active, sub) {
        return '<p class="mast">3bhady · PH203</p>' + nav(active) +
            '<h1 class="title">PH203 · Practical quizzes</h1>' +
            '<p class="fact"><span>6 أقسام</span><span>120 سؤال</span>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + '</p>';
    }
    function slide(q) {
        var box = q.box || [0, 0, 0, 0];
        return '<figure class="slide"><div class="slidewrap"><img loading="lazy" src="' + esc(q.img) + '" alt="السلايد اللي فيها الإجابة" />' +
            '<span class="circle" style="left:' + (box[0] * 100) + '%;top:' + (box[1] * 100) + '%;width:' + Math.max(4, (box[2] - box[0]) * 100) + '%;height:' + Math.max(3, (box[3] - box[1]) * 100) + '%"></span></div>' +
            '<figcaption>صورة السلايد نفسها، والدايرة على مكان الإجابة.</figcaption></figure>';
    }
    function correction(q, picked) {
        var st = picked === undefined ? 'blank' : (picked === q.ans ? 'ok' : 'no');
        var tag = st === 'ok' ? '✓ إجابة صح' : st === 'no' ? '✗ إجابة غلط' : '— مش مجاوب';
        return '<div class="fix ' + (st === 'blank' ? '' : st) + '">' +
            '<div class="fixhead"><span class="tag ' + (st === 'blank' ? '' : st) + '">' + tag + '</span>' +
            '<span class="tag ans">الإجابة الصح: ' + LET[q.ans] + '</span></div>' +
            '<p class="ar">' + esc(q.ar) + '</p>' +
            '<p class="why">' + esc(q.why) + '</p>' +
            '<ul class="lines">' + q.notes.map(function (n, i) {
                return n ? '<li class="' + (i === q.ans ? 'isans' : '') + '"><span class="linekey">' + LET[i] + '</span><span>' + esc(n) + '</span></li>' : '';
            }).join('') + '</ul>' +
            '<div class="srcs"><p class="src"><span class="srclabel">السؤال</span>' + esc(q.bank) + '</p>' +
            '<p class="src"><span class="srclabel">الإجابة في</span>' + esc(q.slide) + '</p></div>' + slide(q) + '</div>';
    }

    /* ------------------------------------------------------------------ home */
    function home() {
        var h = allHist(), lat = latest();
        var due = 0, tries = 0;
        DATA.forEach(function (s) {
            tries += h[s.id].length;
            s.q.forEach(function (q) { if (lat[q.id] && lat[q.id].picked !== q.ans) due++; });
        });
        var cards = DATA.map(function (s, i) {
            var list = h[s.id];
            var best = list.length ? Math.max.apply(null, list.map(function (a) { return a.right; })) : null;
            var meta = list.length ? '<span class="cmeta done">آخر مرة ' + list[0].right + '/' + list[0].total + ' · أحسن مرة ' + best + '/' + s.q.length + ' · ' + list.length + ' محاولة</span>' : '';
            return '<li><a class="cardlink" href="#/' + s.id + '"><span class="num">' + ('0' + (i + 1)).slice(-2) + '</span>' +
                '<span class="cbody"><span class="cname">' + esc(s.title) + '</span><span class="csub">' + esc(s.titleAr) + '</span>' +
                '<span class="cmeta">' + s.q.length + ' سؤال · امتحان أو مذاكرة</span>' + meta + '</span><span class="cgo">←</span></a></li>';
        }).join('');
        return head('home') +
            '<p class="intro">ستة امتحانات على العملي، كل قسم على لينك لوحده. كل قسم تشغّله <b>امتحان</b> (وقت بيعدّ والتصحيح في الآخر) أو <b>مذاكرة</b> (تصحيح بعد كل سؤال). وبعد كل سؤال: السؤال بالعربي، وليه الإجابة صح، ولكل اختيار تاني ليه هو غلط، ومصدر السؤال، وصورة السلايد وعليها دايرة على مكان الإجابة.</p>' +
            '<ul class="grid">' + cards + '</ul>' +
            '<div class="tiles">' +
            '<a class="tile" href="#/mistakes"><b>' + due + '</b><span>سؤال في دفتر الأخطاء</span></a>' +
            '<a class="tile" href="#/history"><b>' + tries + '</b><span>محاولة في سجلك</span></a>' +
            '<a class="tile" href="#/weak"><b>' + DATA.length + '</b><span>أقسام بنحسب نقط ضعفك فيها</span></a>' +
            '<a class="tile" href="#/plan"><b>خطة</b><span>مذاكرة على حسب مستواك</span></a></div>';
    }

    /* ------------------------------------------------------------------ quiz */
    var run = null;
    function quizScreen(s) {
        if (!run || run.id !== s.id) run = null;
        if (!run) {
            return head('home') + '<div class="bar"><a class="back" href="#/">← كل الأقسام</a><span class="count">' + s.q.length + ' سؤال</span></div>' +
                '<div class="qhead"><p class="kicker">' + esc(s.full) + '</p><h2 class="qtitle">' + esc(s.title) + '</h2><p class="qsub">' + esc(s.titleAr) + '</p></div>' +
                '<div class="modes"><button class="mode" data-act="mode" data-mode="exam"><b>امتحان</b><span>وقت بيعدّ (' + Math.round(s.q.length * 72 / 60) + ' دقيقة)، تصحيح ودرجة في الآخر زي الفورماتيف.</span></button>' +
                '<button class="mode" data-act="mode" data-mode="practice"><b>مذاكرة</b><span>تصحيح بعد كل سؤال، وسبب الإجابة وصورة السلايد على طول.</span></button></div>';
        }
        var total = s.q.length;
        var answered = Object.keys(run.picks).length;
        var right = 0;
        s.q.forEach(function (q) { if (run.picks[q.id] === q.ans) right++; });
        var pct = Math.round(right / total * 100);
        var body = s.q.map(function (q) {
            var picked = run.picks[q.id];
            var done = run.graded || (run.mode === 'practice' && picked !== undefined);
            var opts = q.opts.map(function (o, oi) {
                var cls = 'opt';
                if (done) { if (oi === q.ans) cls += ' right'; else if (picked === oi) cls += ' wrong'; }
                else if (picked === oi) cls += ' sel';
                var mark = done && oi === q.ans ? '<span class="mark">✓</span>' : (done && picked === oi && oi !== q.ans ? '<span class="mark">✗</span>' : '');
                return '<li><button class="' + cls + '" data-act="pick" data-q="' + q.id + '" data-o="' + oi + '"><span class="key">' + LET[oi] + '</span><span>' + esc(o) + '</span>' + mark + '</button></li>';
            }).join('');
            return '<div class="q"><p class="qn">سؤال ' + q.n + '</p><p class="stem">' + esc(q.en) + '</p><ul class="opts">' + opts + '</ul>' +
                (done ? correction(q, picked) : '') + '</div>';
        }).join('');

        var score = '';
        if (run.graded) {
            score = '<div class="score"><span class="big">' + right + '<i>/' + total + '</i></span><span class="body">' +
                '<span class="line">' + (right === total ? 'كله صح — تمام' : right >= total * 0.7 ? 'كويس، وفيه كام حاجة تراجعها' : 'محتاج مراجعة للأقسام دي') + '</span>' +
                '<span class="sbar"><span style="width:' + pct + '%"></span></span>' +
                '<span class="meta">' + pct + '% صح · ' + (total - right) + ' محتاج مراجعة · اتحفظت في سجلك</span></span></div>';
            var wrong = s.q.filter(function (q) { return run.picks[q.id] !== q.ans; });
            if (wrong.length) {
                score += '<div class="mistakes"><h4>أخطاء الورقة دي (' + wrong.length + ') — اتحفظت في دفتر الأخطاء</h4><ul>' +
                    wrong.map(function (q) {
                        return '<li><span class="mn">سؤال ' + q.n + '</span><span class="ma">الصح ' + LET[q.ans] + '</span><span class="mt">' + esc(q.en) + '</span></li>';
                    }).join('') + '</ul></div>';
            }
        }
        var clock = '';
        if (run.mode === 'exam' && !run.graded && run.left !== null) {
            var m = Math.floor(run.left / 60), sec = run.left % 60;
            clock = '<span class="clock' + (run.left < 60 ? ' low' : '') + '">' + m + ':' + ('0' + sec).slice(-2) + '</span>';
        }
        return head('home') +
            '<div class="bar"><a class="back" href="#/">← كل الأقسام</a><span class="count"><span class="chip">' + (run.mode === 'exam' ? 'امتحان' : 'مذاكرة') + '</span>جاوبت <b>' + answered + '</b> من ' + total + clock + '</span></div>' +
            '<div class="progress"><span style="width:' + (answered / total * 100) + '%"></span></div>' +
            '<div class="qhead"><p class="kicker">' + esc(s.full) + '</p><h2 class="qtitle">' + esc(s.title) + '</h2><p class="qsub">' + esc(s.titleAr) + '</p></div>' +
            score + body +
            '<div class="actions">' + (run.mode === 'exam' && !run.graded ? '<button class="btn" data-act="grade">صحّح الامتحان</button>' : '') +
            '<button class="btn ghost" data-act="restart">ابدأ من جديد</button></div>';
    }

    function startMode(s, mode) {
        run = { id: s.id, mode: mode, picks: {}, graded: false, left: null, at: new Date().toISOString(), timer: null };
        if (mode === 'exam') {
            run.left = Math.round(s.q.length * 72);
            run.timer = setInterval(function () {
                if (!run || run.graded) { clearInterval(run.timer); return; }
                run.left--;
                if (run.left <= 0) { finish(s); return; }
                var el = document.querySelector('.clock');
                if (el) {
                    var m = Math.floor(run.left / 60), sec = run.left % 60;
                    el.textContent = m + ':' + ('0' + sec).slice(-2);
                    if (run.left < 60) el.className = 'clock low';
                }
            }, 1000);
        }
        render();
    }
    function finish(s) {
        if (!run) return;
        var right = 0;
        s.q.forEach(function (q) { if (run.picks[q.id] === q.ans) right++; });
        run.graded = true;
        if (run.timer) clearInterval(run.timer);
        push(s.id, { at: run.mode === 'practice' ? run.at : new Date().toISOString(), mode: run.mode, right: right, total: s.q.length, answers: run.picks });
        render();
    }

    /* -------------------------------------------------------------- notebook */
    function everWrong() {
        var out = {};
        DATA.forEach(function (s) {
            hist(s.id).forEach(function (a) {
                Object.keys(a.answers || {}).forEach(function (qid) {
                    var e = QINDEX[qid];
                    if (!e) return;
                    if (a.answers[qid] === e.q.ans) return;
                    var cur = out[qid];
                    if (!cur || (a.at && (!cur.at || a.at < cur.at))) out[qid] = { picked: a.answers[qid], at: a.at, sectionId: s.id };
                });
            });
        });
        return out;
    }

    /* Mistakes stay saved per section, even after a retake gets them right. */
    function mistakesScreen(showCleared) {
        var ever = everWrong();
        var lat = latest();
        var due = Object.keys(ever);
        var cleared = Object.keys(ever).filter(function (qid) {
            return QINDEX[qid] && lat[qid] && lat[qid].picked === QINDEX[qid].q.ans;
        });
        var list = (showCleared ? cleared : due);
        var groups = {};
        list.forEach(function (qid) {
            var e = QINDEX[qid];
            if (!e) return;
            (groups[e.s.id] = groups[e.s.id] || []).push(qid);
        });
        var h = allHist();
        var body = list.length ? DATA.filter(function (s) { return groups[s.id] && groups[s.id].length; }).map(function (s) {
            var atts = h[s.id] || [];
            var last = atts.length ? atts[0] : null;
            var items = groups[s.id].sort(function (a, b) { return QINDEX[a].q.n - QINDEX[b].q.n; }).map(function (qid) {
                var e = QINDEX[qid], l = showCleared ? lat[qid] : ever[qid];
                return '<details class="nb"><summary><span class="nbn">سؤال ' + e.q.n + '</span>' +
                    '<span class="nbt">' + esc(e.q.en) + '</span>' +
                    '<span class="nbm">إجابتك: ' + (l.picked === undefined ? '—' : LET[l.picked]) + ' · الصح: ' + LET[e.q.ans] + (l.at ? ' · ' + fmt(l.at) : '') + '</span></summary>' +
                    '<div class="nbbody">' + correction(e.q, l.picked) + '</div></details>';
            }).join('');
            return '<details class="exbox"><summary class="exsum"><span class="extitle">' + esc(s.title) + '</span>' +
                '<span class="exmeta">' + (last ? last.right + '/' + last.total + ' · ' : '') + groups[s.id].length + ' خطأ</span></summary>' +
                '<div class="exbody">' + items + '</div></details>';
        }).join('') : '<p class="empty">' + (showCleared ? 'لسه مفيش أسئلة اتصلحت بعد ما كانت غلط.' : 'مفيش أخطاء محفوظة. أول ما تحل أي ورقة، أي سؤال تغلط فيه هيظهر هنا لوحده.') + '</p>';
        return head('mistakes') + '<div class="bar"><a class="back" href="#/">← الأقسام</a><span class="count">دفتر الأخطاء</span></div>' +
            '<div class="qhead"><p class="kicker">كل الأقسام</p><h2 class="qtitle">دفتر الأخطاء</h2><p class="qsub">كل سؤال غلطت فيه، محفوظ وبيتفتح تاني بسبب الإجابة وصورة السلايد.</p></div>' +
            '<div class="tabs"><button class="tab ' + (showCleared ? '' : 'on') + '" data-act="tab" data-tab="due">مستحق (' + due.length + ')</button>' +
            '<button class="tab ' + (showCleared ? 'on' : '') + '" data-act="tab" data-tab="cleared">اتصلح (' + cleared.length + ')</button></div>' + body;
    }

    /* --------------------------------------------------------------- history */
    function historyScreen() {
        var h = allHist();
        return head('history') + '<div class="bar"><a class="back" href="#/">← الأقسام</a><span class="count">سجلي</span></div>' +
            '<div class="qhead"><p class="kicker">كل محاولاتك</p><h2 class="qtitle">سجلي</h2><p class="qsub">آخر 12 محاولة لكل قسم، محفوظة على المتصفح ده.</p></div>' +
            DATA.map(function (s) {
                var list = h[s.id];
                return '<div class="hist"><div class="histhead"><h3>' + esc(s.title) + '</h3><span>' + (list.length ? list.length + ' محاولة' : 'لسه مفيش محاولات') + '</span></div>' +
                    (list.length ? '<ul>' + list.map(function (a) {
                        return '<li><span class="hscore">' + a.right + '/' + a.total + '</span>' +
                            '<span class="hbar"><span style="width:' + Math.round(a.right / a.total * 100) + '%"></span></span>' +
                            '<span class="hmode">' + (a.mode === 'exam' ? 'امتحان' : 'مذاكرة') + '</span>' +
                            '<span class="hat">' + fmt(a.at) + '</span></li>';
                    }).join('') + '</ul>' : '') + '</div>';
            }).join('');
    }

    /* ------------------------------------------------------------ weak spots */
    function weakScreen() {
        var h = allHist(), lat = latest();
        var rows = DATA.map(function (s) {
            var list = h[s.id], right = 0, tries = 0;
            list.forEach(function (a) { right += a.right; tries += a.total; });
            var due = s.q.filter(function (q) { return lat[q.id] && lat[q.id].picked !== q.ans; }).length;
            return { s: s, acc: tries ? Math.round(right / tries * 100) : null, due: due, n: list.length };
        }).sort(function (a, b) { return (a.acc === null ? 101 : a.acc) - (b.acc === null ? 101 : b.acc); });
        var misses = {};
        DATA.forEach(function (s) {
            h[s.id].forEach(function (a) {
                Object.keys(a.answers || {}).forEach(function (qid) {
                    var q = QINDEX[qid] && QINDEX[qid].q;
                    if (q && a.answers[qid] !== q.ans) misses[qid] = (misses[qid] || 0) + 1;
                });
            });
        });
        var top = Object.keys(misses).sort(function (a, b) { return misses[b] - misses[a]; }).slice(0, 8);
        return head('weak') + '<div class="bar"><a class="back" href="#/">← الأقسام</a><span class="count">نقط الضعف</span></div>' +
            '<div class="qhead"><p class="kicker">من سجلك</p><h2 class="qtitle">نقط الضعف</h2><p class="qsub">الأقسام مرتبة من الأضعف للأقوى، والأسئلة اللي بتتكرر فيها الغلطة.</p></div>' +
            '<div class="hist">' + rows.map(function (r) {
                return '<div class="weakrow"><span class="weakname">' + esc(r.s.title) + '</span>' +
                    '<span class="hbar"><span style="width:' + (r.acc === null ? 0 : r.acc) + '%"></span></span>' +
                    '<span class="weaknum">' + (r.acc === null ? '—' : r.acc + '%') + '</span>' +
                    '<span class="weakmeta">' + (r.n ? r.n + ' محاولة · ' + r.due + ' مستحق' : 'متحلّش') + '</span></div>';
            }).join('') + '</div>' +
            (top.length ? '<div class="mistakes"><h4>أكتر أسئلة بتتكرر فيها الغلطة</h4><ul>' + top.map(function (qid) {
                return '<li><span class="mn">' + misses[qid] + '×</span><span class="ma">' + esc(QINDEX[qid].s.title) + '</span><span class="mt">' + esc(QINDEX[qid].q.en) + '</span></li>';
            }).join('') + '</ul></div>' : '');
    }

    /* ------------------------------------------------------------- review */
    function reviewScreen() {
        var lat = latest();
        var totalDue = 0;
        var groups = DATA.map(function (s) {
            var due = s.q.filter(function (q) { return lat[q.id] && lat[q.id].picked !== q.ans; });
            var fresh = s.q.filter(function (q) { return !lat[q.id]; });
            totalDue += due.length;
            return { s: s, due: due, fresh: fresh };
        });
        return head('review') + '<div class="bar"><a class="back" href="#/">← الأقسام</a><span class="count">مراجعة مستحقة</span></div>' +
            '<div class="qhead"><p class="kicker">اللي محتاج ترجع له</p><h2 class="qtitle">مراجعة مستحقة</h2><p class="qsub">أي سؤال آخر مرة جاوبته غلط بيبقى مستحق لحد ما تجاوبه صح. الأسئلة اللي لسه متحلّتش مكتوبة لوحدها.</p></div>' +
            '<p class="bignum">' + totalDue + '<i>سؤال مستحق</i></p>' +
            groups.map(function (g) {
                return '<div class="hist"><div class="histhead"><h3>' + esc(g.s.title) + '</h3><span>' + g.due.length + ' مستحق · ' + g.fresh.length + ' متحلّش</span></div>' +
                    (g.due.length ? '<ul class="due">' + g.due.map(function (q) {
                        return '<li><span class="mn">سؤال ' + q.n + '</span><span class="mt">' + esc(q.en) + '</span></li>';
                    }).join('') + '</ul>' : '<p class="empty">مفيش حاجة مستحقة هنا.</p>') +
                    '<a class="linkbtn" href="#/' + g.s.id + '">ذاكر القسم ده ←</a></div>';
            }).join('');
    }

    /* ---------------------------------------------------------------- plan */
    function planScreen() {
        var h = allHist(), lat = latest();
        var rows = DATA.map(function (s) {
            var list = h[s.id], right = 0, tries = 0;
            list.forEach(function (a) { right += a.right; tries += a.total; });
            var due = s.q.filter(function (q) { return lat[q.id] && lat[q.id].picked !== q.ans; }).length;
            var fresh = s.q.filter(function (q) { return !lat[q.id]; }).length;
            var acc = tries ? Math.round(right / tries * 100) : null;
            return { s: s, acc: acc, due: due, fresh: fresh, w: (acc === null ? 100 : 100 - acc) + due * 3 + fresh * 0.5 };
        }).sort(function (a, b) { return b.w - a.w; });
        var days = ['النهاردة', 'بكرة', 'بعد بكرة', 'اليوم الرابع', 'اليوم الخامس', 'اليوم السادس'];
        return head('plan') + '<div class="bar"><a class="back" href="#/">← الأقسام</a><span class="count">خطة المذاكرة</span></div>' +
            '<div class="qhead"><p class="kicker">مرتبة على مستواك</p><h2 class="qtitle">خطة المذاكرة</h2><p class="qsub">الترتيب محسوب من درجاتك: القسم الأضعف وفيه أسئلة مستحقة بيجي الأول. كل يوم قسم.</p></div>' +
            '<ol class="plan">' + rows.map(function (r, i) {
                return '<li><span class="pday">' + (days[i] || 'يوم ' + (i + 1)) + '</span>' +
                    '<span class="pbody"><span class="pname">' + esc(r.s.title) + '</span>' +
                    '<span class="pmeta">' + (r.acc === null ? 'لسه متحلّش' : 'مستواك ' + r.acc + '%') + ' · ' + r.due + ' مستحق · ' + r.fresh + ' متحلّش</span></span>' +
                    '<a class="linkbtn" href="#/' + r.s.id + '">ابدأ ←</a></li>';
            }).join('') + '</ol>';
    }

    /* -------------------------------------------------------------- backup */
    function backupScreen(msg) {
        var payload = { app: 'ph203', v: 1, at: new Date().toISOString(), data: {} };
        DATA.forEach(function (s) { payload.data[hkey(s.id)] = hist(s.id); });
        return head('backup') + '<div class="bar"><a class="back" href="#/">← الأقسام</a><span class="count">نسخة احتياطية</span></div>' +
            '<div class="qhead"><p class="kicker">سجلك في إيدك</p><h2 class="qtitle">نسخة احتياطية</h2><p class="qsub">انسخ النص ده واحفظه عندك، ولو غيّرت المتصفح الصقه في خانة الاستيراد ويرجع سجلك وأخطاءك.</p></div>' +
            '<label class="field"><span>التصدير</span><textarea rows="8" readonly>' + esc(JSON.stringify(payload)) + '</textarea></label>' +
            '<label class="field"><span>الاستيراد</span><textarea rows="6" id="importbox" placeholder="الصق النسخة هنا"></textarea></label>' +
            '<div class="actions"><button class="btn" data-act="import">استيراد</button></div>' +
            (msg ? '<p class="empty">' + esc(msg) + '</p>' : '');
    }

    /* --------------------------------------------------------------- render */
    var view = { name: 'home' };
    function route() {
        var h = (location.hash || '#/').replace(/^#\/?/, '');
        var parts = h.split('/');
        if (parts[0] === '' ) { view = { name: 'home' }; }
        else if (parts[0] === 'mistakes') { view = { name: 'mistakes', cleared: false }; }
        else if (parts[0] === 'history') { view = { name: 'history' }; }
        else if (parts[0] === 'weak') { view = { name: 'weak' }; }
        else if (parts[0] === 'review') { view = { name: 'review' }; }
        else if (parts[0] === 'plan') { view = { name: 'plan' }; }
        else if (parts[0] === 'backup') { view = { name: 'backup' }; }
        else {
            var s = DATA.filter(function (x) { return x.id === parts[0]; })[0];
            view = s ? { name: 'quiz', section: s } : { name: 'home' };
        }
        render();
        window.scrollTo(0, 0);
    }
    function render() {
        var html = '';
        if (view.name === 'home') html = home();
        else if (view.name === 'quiz') html = quizScreen(view.section);
        else if (view.name === 'mistakes') html = mistakesScreen(view.cleared);
        else if (view.name === 'history') html = historyScreen();
        else if (view.name === 'weak') html = weakScreen();
        else if (view.name === 'review') html = reviewScreen();
        else if (view.name === 'plan') html = planScreen();
        else if (view.name === 'backup') html = backupScreen(view.msg);
        root.innerHTML = html + '<p class="empty" style="margin-top:26px;border-top:1px solid var(--line);padding-top:14px">الإجابات متأكد منها من سلايدات العملي (Section 1–5، و6–11 للحسابات)، وصورة السلايد والدايرة بتوريك مكان الإجابة بالظبط. سجلك على المتصفح ده بس، ونسخته الاحتياطية مسؤوليتك تحفظها.</p>';
    }

    root.addEventListener('click', function (e) {
        var el = e.target.closest('[data-act]');
        if (!el) return;
        var act = el.getAttribute('data-act');
        if (act === 'mode') {
            startMode(view.section, el.getAttribute('data-mode'));
        } else if (act === 'pick') {
            if (!run || run.graded) return;
            var qid = el.getAttribute('data-q'), oi = Number(el.getAttribute('data-o'));
            if (run.mode === 'practice' && run.picks[qid] !== undefined) return;
            run.picks[qid] = oi;
            if (run.mode === 'practice') {
                var s = view.section, right = 0;
                s.q.forEach(function (q) { if (run.picks[q.id] === q.ans) right++; });
                upsert(s.id, { at: run.at, mode: 'practice', right: right, total: s.q.length, answers: run.picks });
            }
            render();
        } else if (act === 'grade') {
            finish(view.section);
        } else if (act === 'restart') {
            if (run && run.timer) clearInterval(run.timer);
            run = null;
            render();
        } else if (act === 'tab') {
            view.cleared = el.getAttribute('data-tab') === 'cleared';
            render();
        } else if (act === 'import') {
            var box = document.getElementById('importbox');
            var msg = '';
            try {
                var parsed = JSON.parse(box.value);
                var src = parsed && parsed.data ? parsed.data : parsed;
                var n = 0;
                DATA.forEach(function (s) {
                    var v = src[hkey(s.id)];
                    if (Array.isArray(v)) { saveHist(s.id, v); n += v.length; }
                });
                msg = n ? 'اتقرأ ' + n + ' محاولة واترجعوا لسجلك.' : 'الملف مافيهوش محاولات لـ PH203.';
            } catch (err) {
                msg = 'الملف مش صالح. الصق النسخة زي ما هي من خانة التصدير.';
            }
            view = { name: 'backup', msg: msg };
            render();
        }
    });

    window.addEventListener('hashchange', route);
    route();
})();
