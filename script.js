/* ========================================
   ملف جافاسكريبت - محراب رمضان
   نسخة متطورة - مع أوقات أذان تلقائية وقصص متوسعة
   ======================================== */

// ================================================
// بدء التطبيق فوراً
// ================================================
(function() {
    'use strict';

    // ================================================
    // إزالة شاشة التحميل
    // ================================================
    function removeLoadingScreen() {
        const loader = document.getElementById('loadingScreen');
        if (loader) {
            loader.style.display = 'none';
            loader.remove();
        }
    }

    // ================================================
    // نظام تحديد الموقع وأوقات الصلاة
    // ================================================
    const PrayerTimesApp = {
        userCity: 'مكة المكرمة',
        userCountry: 'السعودية',
        locationLoaded: false,
        prayerTimes: [],
        nextPrayer: '',
        nextPrayerTime: '',
        
        async init() {
            console.log('🕌 بدء تحديد موقع المستخدم...');
            await this.getUserLocation();
            this.startPrayerUpdates();
        },

        // الحصول على موقع المستخدم
        getUserLocation() {
            return new Promise((resolve) => {
                if (!navigator.geolocation) {
                    console.log('⚠️ المتصفح لا يدعم تحديد الموقع');
                    this.userCity = 'مكة المكرمة';
                    this.userCountry = 'السعودية';
                    this.fetchPrayerTimes(21.4225, 39.8262); // مكة
                    resolve();
                    return;
                }

                navigator.geolocation.getCurrentPosition(
                    (position) => {
                        const lat = position.coords.latitude;
                        const lon = position.coords.longitude;
                        console.log(`📍 تم تحديد الموقع: ${lat}, ${lon}`);
                        this.getCityName(lat, lon);
                        this.fetchPrayerTimes(lat, lon);
                        resolve();
                    },
                    (error) => {
                        console.log('⚠️ فشل تحديد الموقع، استخدام مكة:', error.message);
                        this.userCity = 'مكة المكرمة';
                        this.userCountry = 'السعودية';
                        this.fetchPrayerTimes(21.4225, 39.8262);
                        resolve();
                    },
                    {
                        enableHighAccuracy: true,
                        timeout: 10000,
                        maximumAge: 0
                    }
                );
            });
        },

        // الحصول على اسم المدينة من الإحداثيات
        async getCityName(lat, lon) {
            try {
                const response = await fetch(
                    `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&accept-language=ar`
                );
                const data = await response.json();
                
                if (data.address) {
                    this.userCity = data.address.city || data.address.town || data.address.village || 'مدينة غير معروفة';
                    this.userCountry = data.address.country || 'بلد غير معروف';
                    console.log(`🏙️ المدينة: ${this.userCity}, ${this.userCountry}`);
                    
                    // تحديث واجهة المستخدم
                    this.updateLocationUI();
                }
            } catch (error) {
                console.log('⚠️ فشل الحصول على اسم المدينة:', error);
            }
        },

        // جلب أوقات الصلاة
        async fetchPrayerTimes(lat, lon) {
            try {
                const date = new Date();
                const day = date.getDate();
                const month = date.getMonth() + 1;
                const year = date.getFullYear();
                
                const response = await fetch(
                    `https://api.aladhan.com/v1/timings/${day}-${month}-${year}?latitude=${lat}&longitude=${lon}&method=4&school=1`
                );
                const data = await response.json();
                
                if (data.code === 200 && data.data) {
                    const timings = data.data.timings;
                    this.prayerTimes = [
                        { name: 'الفجر', time: timings.Fajr, icon: '🌅' },
                        { name: 'الشروق', time: timings.Sunrise, icon: '☀️' },
                        { name: 'الظهر', time: timings.Dhuhr, icon: '☀️' },
                        { name: 'العصر', time: timings.Asr, icon: '🌤️' },
                        { name: 'المغرب', time: timings.Maghrib, icon: '🌆' },
                        { name: 'العشاء', time: timings.Isha, icon: '🌙' },
                        { name: 'التهجد', time: '02:00', icon: '✨' }
                    ];
                    
                    console.log('✅ تم جلب أوقات الصلاة');
                    this.calculateNextPrayer();
                    this.updatePrayerTimesUI();
                }
            } catch (error) {
                console.log('⚠️ فشل جلب أوقات الصلاة:', error);
                // استخدام أوقات افتراضية
                this.prayerTimes = [
                    { name: 'الفجر', time: '04:30', icon: '🌅' },
                    { name: 'الشروق', time: '06:00', icon: '☀️' },
                    { name: 'الظهر', time: '12:00', icon: '☀️' },
                    { name: 'العصر', time: '15:30', icon: '🌤️' },
                    { name: 'المغرب', time: '18:15', icon: '🌆' },
                    { name: 'العشاء', time: '19:45', icon: '🌙' },
                    { name: 'التهجد', time: '02:00', icon: '✨' }
                ];
                this.calculateNextPrayer();
                this.updatePrayerTimesUI();
            }
        },

        // حساب الصلاة القادمة
        calculateNextPrayer() {
            const now = new Date();
            const currentTime = now.getHours() * 60 + now.getMinutes();
            
            let nextPrayer = null;
            let minDiff = Infinity;
            
            this.prayerTimes.forEach(prayer => {
                const [hours, minutes] = prayer.time.split(':').map(Number);
                const prayerMinutes = hours * 60 + minutes;
                
                let diff = prayerMinutes - currentTime;
                if (diff < 0) diff += 24 * 60; // ليوم غد
                
                if (diff < minDiff) {
                    minDiff = diff;
                    nextPrayer = prayer;
                }
            });
            
            if (nextPrayer) {
                this.nextPrayer = nextPrayer.name;
                this.nextPrayerTime = nextPrayer.time;
            }
        },

        // تحديث واجهة المستخدم بالموقع
        updateLocationUI() {
            const locationEl = document.getElementById('userLocation');
            if (locationEl) {
                locationEl.innerHTML = `📍 ${this.userCity}، ${this.userCountry}`;
            }
        },

        // تحديث واجهة المستخدم بأوقات الصلاة
        updatePrayerTimesUI() {
            const container = document.getElementById('prayerTimesContainer');
            if (!container) return;
            
            let html = '<div style="margin-bottom: 15px; background: rgba(16,185,129,0.1); padding: 12px; border-radius: 16px;">';
            html += `<span style="color: var(--secondary); font-weight: bold;">🕌 أوقات الصلاة في ${this.userCity}</span>`;
            html += '</div>';
            
            this.prayerTimes.forEach(prayer => {
                const isNext = prayer.name === this.nextPrayer;
                html += `
                    <div class="prayer-card" id="prayer-${prayer.name}" 
                         style="border-right-color: ${isNext ? 'var(--secondary)' : 'var(--primary)'};
                                background: ${isNext ? 'rgba(251,191,36,0.1)' : ''};">
                        <div style="display:flex; justify-content:space-between; align-items:center;">
                            <span style="font-size:24px;">${prayer.icon}</span>
                            <span style="color:var(--primary); font-weight:bold; font-size:16px;">${prayer.name}</span>
                            <span style="background:${isNext ? 'var(--secondary)' : 'var(--primary)'}; 
                                   padding:4px 12px; border-radius:50px; font-size:14px; color:white;">
                                ${prayer.time}
                            </span>
                        </div>
                        ${isNext ? '<div style="margin-top:8px; color:var(--secondary); font-size:14px;">⏰ الصلاة القادمة</div>' : ''}
                    </div>
                `;
            });
            
            container.innerHTML = html;
            this.updateCurrentPrayer();
        },

        // تحديث وقت الصلاة الحالي
        updateCurrentPrayer() {
            const hour = new Date().getHours();
            let current = '';
            if (hour >= 3 && hour < 6) current = 'التهجد';
            else if (hour >= 6 && hour < 12) current = 'الفجر';
            else if (hour >= 12 && hour < 15) current = 'الظهر';
            else if (hour >= 15 && hour < 18) current = 'العصر';
            else if (hour >= 18 && hour < 20) current = 'المغرب';
            else current = 'العشاء';
            
            const el = document.getElementById('duaTime');
            if (el) {
                el.innerHTML = `🕐 الآن وقت ${current} - الدعاء مستجاب إن شاء الله`;
            }
        },

        // بدء التحديثات التلقائية
        startPrayerUpdates() {
            // تحديث كل دقيقة
            setInterval(() => {
                this.calculateNextPrayer();
                this.updatePrayerTimesUI();
                this.updateCurrentPrayer();
            }, 60000);
            
            // تحديث الموقع كل ساعة
            setInterval(() => {
                if (this.locationLoaded) {
                    navigator.geolocation.getCurrentPosition(
                        (position) => {
                            this.fetchPrayerTimes(position.coords.latitude, position.coords.longitude);
                        },
                        () => {}
                    );
                }
            }, 3600000);
        }
    };

    // ================================================
    // نظام التنقل
    // ================================================
    const Navigation = {
        init() {
            console.log('🔄 بدء تشغيل التنقل...');
            
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', () => this.setupNavigation());
            } else {
                this.setupNavigation();
            }
        },

        setupNavigation() {
            const navButtons = document.querySelectorAll('.nav-btn');
            console.log(`✅ تم العثور على ${navButtons.length} أزرار تنقل`);
            
            if (navButtons.length === 0) return;

            navButtons.forEach(btn => {
                btn.removeEventListener('click', this.handleNavClick);
                btn.addEventListener('click', this.handleNavClick.bind(this));
            });

            this.restoreLastPage();
        },

        handleNavClick(e) {
            e.preventDefault();
            e.stopPropagation();
            
            const button = e.currentTarget;
            const pageId = button.dataset.page;
            
            if (!pageId) return;

            const targetPage = document.getElementById(pageId);
            if (!targetPage) return;

            document.querySelectorAll('.page').forEach(page => {
                page.classList.remove('active');
            });

            targetPage.classList.add('active');

            document.querySelectorAll('.nav-btn').forEach(btn => {
                btn.classList.remove('active-nav');
            });
            button.classList.add('active-nav');

            localStorage.setItem('lastPage', pageId);

            if (pageId === 'pageDua') {
                DuaApp.updateDua();
                PrayerTimesApp.updatePrayerTimesUI();
            } else if (pageId === 'pageNawafil') {
                NawafilApp.render();
            }
        },

        restoreLastPage() {
            const lastPage = localStorage.getItem('lastPage') || 'pageKhatma';
            const targetButton = Array.from(document.querySelectorAll('.nav-btn')).find(
                btn => btn.dataset.page === lastPage
            );

            if (targetButton) {
                this.handleNavClick({ currentTarget: targetButton, preventDefault: () => {}, stopPropagation: () => {} });
            }
        }
    };

    // ================================================
    // وحدة ختم القرآن
    // ================================================
    const QuranApp = {
        totalPages: 604,
        currentDay: 0,
        totalDays: 30,
        pagesPerDay: 0,
        khatmatCount: 1,
        dailyPlan: {},
        remainingPages: 0,

        load() {
            this.currentDay = parseInt(localStorage.getItem('quran_day')) || 0;
            this.totalDays = parseInt(localStorage.getItem('quran_totalDays')) || 30;
            this.khatmatCount = parseInt(localStorage.getItem('quran_khatmat')) || 1;
            this.pagesPerDay = parseInt(localStorage.getItem('quran_pagesPerDay')) || 0;
            this.remainingPages = parseInt(localStorage.getItem('quran_remainingPages')) || 0;
            this.dailyPlan = JSON.parse(localStorage.getItem('quran_dailyPlan')) || {};
            
            setTimeout(() => this.updateUI(), 0);
        },

        save() {
            localStorage.setItem('quran_day', this.currentDay);
            localStorage.setItem('quran_totalDays', this.totalDays);
            localStorage.setItem('quran_khatmat', this.khatmatCount);
            localStorage.setItem('quran_pagesPerDay', this.pagesPerDay);
            localStorage.setItem('quran_remainingPages', this.remainingPages);
            localStorage.setItem('quran_dailyPlan', JSON.stringify(this.dailyPlan));
        },

        setupKhatma() {
            const numKhatmat = parseInt(document.getElementById('numKhatmat')?.value || '1');
            const lastDay = parseInt(document.getElementById('lastDay')?.value || '30');
            
            if (numKhatmat < 1 || lastDay < 1 || lastDay > 30) {
                this.showMessage('❌ الرجاء إدخال أرقام صحيحة', 'error');
                return;
            }
            
            this.khatmatCount = numKhatmat;
            this.totalDays = lastDay;
            
            const totalPagesToRead = this.totalPages;
            this.pagesPerDay = Math.floor(totalPagesToRead / lastDay);
            this.remainingPages = totalPagesToRead % lastDay;
            
            this.distributePages();
            this.save();
            this.updateUI();
            
            const planContainer = document.getElementById('dailyPlanContainer');
            if (planContainer) planContainer.style.display = 'block';
            
            this.showMessage(`✅ تم حساب الخطة: ${this.pagesPerDay} صفحة/يوم`);
        },

        distributePages() {
            const times = ['الفجر', 'التهجد', 'العصر', 'الظهر', 'العشاء', 'المغرب'];
            const weights = [0.30, 0.25, 0.20, 0.10, 0.10, 0.05];
            
            this.dailyPlan = {};
            let total = 0;
            
            times.forEach((time, i) => {
                let pages = Math.floor(this.pagesPerDay * weights[i]);
                if (pages === 0 && this.pagesPerDay >= 6) pages = 1;
                this.dailyPlan[time] = pages;
                total += pages;
            });
            
            const diff = this.pagesPerDay - total;
            if (diff !== 0) this.dailyPlan['الفجر'] += diff;
        },

        increaseDay() {
            if (this.currentDay < this.totalDays) {
                this.currentDay++;
                this.save();
                this.updateUI();
                this.showMessage(`🎉 تم إنجاز اليوم ${this.currentDay} من ${this.totalDays}`);
                
                if (this.currentDay === this.totalDays) {
                    this.showCelebration('🎉 الحمد لله تم إكمال ختم القرآن 🎉');
                }
                
                NawafilApp.resetDaily();
            }
        },

        resetProgress() {
            if (confirm('هل أنت متأكد من تصفير التقدم؟')) {
                this.currentDay = 0;
                this.save();
                this.updateUI();
                this.showMessage('🔄 تم تصفير التقدم');
            }
        },

        updateUI() {
            if (!document.getElementById('progressBar')) return;
            
            const percent = this.totalDays > 0 ? (this.currentDay / this.totalDays) * 100 : 0;
            
            document.getElementById('progressBar').style.width = percent + '%';
            document.getElementById('progressPercentage').innerHTML = Math.round(percent) + '%';
            document.getElementById('completedDays').innerHTML = this.currentDay;
            document.getElementById('totalDays').innerHTML = this.totalDays;
            
            const remaining = this.totalDays - this.currentDay;
            document.getElementById('remainingDays').innerHTML = `${remaining} يوم متبقي`;
            
            document.getElementById('pagesReadToday').innerHTML = this.pagesPerDay || 0;
            
            let totalRead = this.currentDay * (this.pagesPerDay || 0);
            if (this.currentDay === this.totalDays) totalRead = this.totalPages;
            document.getElementById('totalPagesRead').innerHTML = totalRead;
            document.getElementById('pagesPerDay').innerHTML = this.pagesPerDay || 0;
            
            this.displayPlan();
            this.displaySummary();
        },

        displayPlan() {
            const planEl = document.getElementById('dailyPlan');
            if (!planEl) return;
            
            const isLastDay = this.currentDay === this.totalDays - 1;
            let plan = {...this.dailyPlan};
            
            if (isLastDay && this.remainingPages > 0) {
                plan['التهجد'] = (plan['التهجد'] || 0) + this.remainingPages;
            }
            
            let text = '';
            let total = 0;
            const order = ['الفجر', 'التهجد', 'العصر', 'الظهر', 'العشاء', 'المغرب'];
            
            order.forEach(time => {
                if (plan[time] && plan[time] > 0) {
                    text += `🕐 ${time}: ${plan[time]} صفحة\n`;
                    total += plan[time];
                }
            });
            
            text += `\n📊 إجمالي اليوم: ${total} صفحة`;
            if (isLastDay && this.remainingPages > 0) {
                text += `\n📌 +${this.remainingPages} صفحة في التهجد (آخر يوم)`;
            }
            
            planEl.innerText = text;
        },

        displaySummary() {
            let summary = document.getElementById('khatmaSummary');
            if (!summary) {
                summary = document.createElement('div');
                summary.id = 'khatmaSummary';
                const container = document.getElementById('statsContainer');
                if (container) container.appendChild(summary);
            }
            
            const totalRead = this.currentDay === this.totalDays ? 
                this.totalPages : this.currentDay * this.pagesPerDay;
            const remaining = Math.max(0, this.totalPages - totalRead);
            
            summary.innerHTML = `
                <div style="background: rgba(16,185,129,0.1); padding: 15px; border-radius: 15px; margin-top: 15px;">
                    <div style="display: flex; justify-content: space-around; text-align: center;">
                        <div>
                            <span style="color: var(--gray); font-size: 14px;">قرأت</span><br>
                            <span style="color: var(--primary); font-size: 24px; font-weight: bold;">${totalRead}</span>
                        </div>
                        <div>
                            <span style="color: var(--gray); font-size: 14px;">بقي</span><br>
                            <span style="color: var(--secondary); font-size: 24px; font-weight: bold;">${remaining}</span>
                        </div>
                    </div>
                </div>
            `;
        },

        showMessage(msg, type = 'success') {
            const notification = document.getElementById('notification');
            if (notification) {
                notification.style.display = 'block';
                notification.style.background = type === 'success' ? '#10b981' : '#ef4444';
                notification.innerHTML = `<div style="padding: 12px; text-align: center; font-weight: bold;">${msg}</div>`;
                setTimeout(() => { 
                    notification.style.display = 'none'; 
                }, 2000);
            }
        },

        showCelebration(msg) {
            const div = document.createElement('div');
            div.style.cssText = `
                position: fixed; 
                top: 50%; 
                left: 50%; 
                transform: translate(-50%, -50%);
                background: linear-gradient(135deg, #10b981, #059669); 
                padding: 30px 20px; 
                border-radius: 30px;
                color: white; 
                font-size: 22px; 
                font-weight: bold; 
                z-index: 9999;
                border: 4px solid white; 
                text-align: center;
                width: 80%;
                max-width: 300px;
                box-shadow: 0 10px 40px rgba(16,185,129,0.5);
            `;
            div.innerHTML = msg;
            document.body.appendChild(div);
            setTimeout(() => div.remove(), 3000);
        }
    };

    // ================================================
    // وحدة الأدعية - موسعة جداً
    // ================================================
    const DuaApp = {
        duas: [
            // أدعية رمضان
            "اللهم بلغنا رمضان وأعنا على صيامه وقيامه إيماناً واحتساباً.",
            "اللهم تقبل منا صيامنا وقيامنا وركوعنا وسجودنا.",
            "اللهم اجعل القرآن ربيع قلوبنا ونور صدورنا وذهاب همومنا.",
            "اللهم أعتق رقابنا من النار في هذا الشهر الكريم.",
            "اللهم اجعلنا من عتقائك من النار في رمضان.",
            "اللهم لا تدع لنا ذنباً إلا غفرته ولا هماً إلا فرجته.",
            "اللهم ارزقنا تلاوة القرآن آناء الليل وأطراف النهار.",
            
            // أدعية عامة
            "اللهم اغفر لنا ولوالدينا وللمسلمين والمسلمات الأحياء منهم والأموات.",
            "ربنا آتنا في الدنيا حسنة وفي الآخرة حسنة وقنا عذاب النار.",
            "اللهم إنك عفو كريم تحب العفو فاعف عنا.",
            "اللهم إنا نسألك الجنة وما قرب إليها من قول وعمل.",
            "اللهم إنا نعوذ بك من النار وما قرب إليها من قول وعمل.",
            "اللهم اجعلنا من المقبولين في هذا الشهر المبارك.",
            "اللهم انفعنا بالقرآن العظيم وارفعنا به في عليين.",
            
            // أدعية الأنبياء
            "ربنا ظلمنا أنفسنا وإن لم تغفر لنا وترحمنا لنكونن من الخاسرين.",
            "رب اشرح لي صدري ويسر لي أمري واحلل عقدة من لساني يفقهوا قولي.",
            "لا إله إلا أنت سبحانك إني كنت من الظالمين.",
            "رب إني لما أنزلت إلي من خير فقير.",
            "رب أوزعني أن أشكر نعمتك التي أنعمت علي وعلى والدي وأن أعمل صالحاً ترضاه.",
            "حسبنا الله سيؤتينا الله من فضله إنا إلى الله راغبون.",
            "رب لا تذرني فرداً وأنت خير الوارثين.",
            
            // أدعية الصباح والمساء
            "اللهم بك أصبحنا وبك أمسينا وبك نحيا وبك نموت وإليك النشور.",
            "اللهم إني أسألك العفو والعافية في الدنيا والآخرة.",
            "اللهم إني أسألك الهدى والتقى والعفاف والغنى.",
            "اللهم إني أعوذ بك من الهم والحزن والعجز والكسل.",
            "اللهم إني أعوذ بك من جهد البلاء ودرك الشقاء وسوء القضاء وشماتة الأعداء.",
            
            // أدعية متنوعة
            "اللهم أحسن عاقبتنا في الأمور كلها، وأجرنا من خزي الدنيا وعذاب الآخرة.",
            "اللهم إني أسألك من الخير كله عاجله وآجله ما علمت منه وما لم أعلم.",
            "اللهم إني أعوذ بك من شر ما عملت ومن شر ما لم أعمل.",
            "اللهم إني أعوذ بك من زوال نعمتك وتحول عافيتك وفجاءة نقمتك وجميع سخطك.",
            "اللهم إني أسألك علماً نافعاً ورزقاً طيباً وعملاً متقبلاً.",
            "اللهم إني أعوذ بك من علم لا ينفع وقلب لا يخشع ودعاء لا يسمع ونفس لا تشبع."
        ],

        load() {
            this.updateDua();
        },

        updateDua() {
            const el = document.getElementById('duaText');
            if (el) {
                const index = Math.floor(Math.random() * this.duas.length);
                el.innerHTML = this.duas[index];
            }
        },

        refreshDua() {
            this.updateDua();
            QuranApp.showMessage('🤲 تم تحديث دعاء اليوم');
        },

        updatePrayerTimes() {
            PrayerTimesApp.updatePrayerTimesUI();
        },

        updateCurrentPrayer() {
            PrayerTimesApp.updateCurrentPrayer();
        }
    };

    // ================================================
    // وحدة النوافل
    // ================================================
    const NawafilApp = {
        nawafil: [
            '✨ سنة الفجر', '☀️ صلاة الضحى', '🕌 سنة الظهر',
            '📿 سنة العصر', '🌆 سنة المغرب', '🌙 سنة العشاء',
            '🕋 التراويح', '✨ الوتر', '⭐ قيام الليل'
        ],
        
        checked: [],

        load() {
            const saved = localStorage.getItem('nawafil_checked');
            this.checked = saved ? JSON.parse(saved) : new Array(9).fill(false);
            this.render();
        },

        save() {
            localStorage.setItem('nawafil_checked', JSON.stringify(this.checked));
        },

        render() {
            this.renderCheckboxes();
            this.updateStats();
        },

        renderCheckboxes() {
            const container = document.getElementById('nawafilCheckboxes');
            if (!container) return;
            
            let html = '';
            this.nawafil.forEach((name, i) => {
                html += `
                    <label style="display:flex; align-items:center; gap:12px; padding:14px; 
                        background:rgba(255,255,255,0.05); border-radius:16px; margin-bottom:10px;
                        border: ${this.checked[i] ? '2px solid #10b981' : '1px solid transparent'};
                        transition: all 0.2s ease;">
                        <input type="checkbox" ${this.checked[i] ? 'checked' : ''} 
                            onchange="NawafilApp.toggle(${i})" 
                            style="width:22px; height:22px; accent-color:#10b981; cursor:pointer;">
                        <span style="flex:1; color:${this.checked[i] ? '#10b981' : 'white'}; font-weight:${this.checked[i] ? 'bold' : 'normal'};">${name}</span>
                        <span style="background:${this.checked[i] ? '#10b981' : '#64748b'}; 
                            padding:4px 12px; border-radius:50px; font-size:12px; color:white;">
                            ${this.checked[i] ? '✔ تم' : '⏳'}
                        </span>
                    </label>
                `;
            });
            container.innerHTML = html;
        },

        toggle(i) {
            this.checked[i] = !this.checked[i];
            this.save();
            this.renderCheckboxes();
            this.updateStats();
        },

        resetDaily() {
            this.checked = new Array(9).fill(false);
            this.save();
            this.renderCheckboxes();
            this.updateStats();
            QuranApp.showMessage('✨ تم بدء يوم جديد');
        },

        updateStats() {
            const completed = this.checked.filter(Boolean).length;
            const total = this.checked.length;
            const percent = (completed / total) * 100;
            
            const el = document.getElementById('nawafilProgress');
            const bar = document.getElementById('nawafilProgressBar');
            
            if (el) el.innerHTML = `${completed}/${total}`;
            if (bar) bar.style.width = percent + '%';
        },

        saveAll() {
            this.save();
            QuranApp.showMessage('💾 تم حفظ التقدم');
        }
    };

    // ================================================
    // وحدة المسبحة
    // ================================================
    const TasbihApp = {
        count: 0,

        load() {
            this.count = parseInt(localStorage.getItem('tasbih_count')) || 0;
            this.updateUI();
        },

        save() {
            localStorage.setItem('tasbih_count', this.count);
        },

        increment() {
            this.count++;
            this.save();
            this.updateUI();
            if (this.count % 33 === 0) {
                QuranApp.showMessage(`✨ وصلت إلى ${this.count} تسبيحة`);
            }
            if (this.count % 100 === 0) {
                QuranApp.showMessage(`🎉 ماشاء الله! ${this.count} تسبيحة`);
            }
            if (this.count % 1000 === 0) {
                QuranApp.showMessage(`🌟 ألف تسبيحة! اللهم لك الحمد`);
            }
        },

        reset() {
            if (confirm('هل أنت متأكد من تصفير المسبحة؟')) {
                this.count = 0;
                this.save();
                this.updateUI();
                QuranApp.showMessage('🔄 تم تصفير المسبحة');
            }
        },

        updateUI() {
            const el = document.getElementById('tasbihCount');
            if (el) el.innerHTML = this.count;
            
            const goal = document.getElementById('tasbihGoal');
            if (goal) {
                const to33 = 33 - (this.count % 33);
                const to34 = 34 - (this.count % 34);
                goal.innerHTML = `🎯 ${this.count} | 33: ${to33} | 34: ${to34}`;
            }
        }
    };

    // ================================================
    // وحدة قصص الأنبياء - موسعة جداً
    // ================================================
    const StoriesApp = {
        stories: [
            // 1. قصة آدم عليه السلام
            {
                title: 'آدم عليه السلام',
                content: 'أبو البشر، خلقه الله بيده ونفخ فيه من روحه، وأسجد له الملائكة، وعلمه الأسماء كلها. أسكنه الجنة هو وزوجته حواء، ثم أهبطا إلى الأرض بعد أن أكلا من الشجرة التي نُهيا عنها. تاب الله عليه وجعله أول الأنبياء وخلق من ذريته البشر جميعاً.',
                quran: 'وَعَلَّمَ آدَمَ الْأَسْمَاءَ كُلَّهَا ثُمَّ عَرَضَهُمْ عَلَى الْمَلَائِكَةِ'
            },
            
            // 2. قصة إدريس عليه السلام
            {
                title: 'إدريس عليه السلام',
                content: 'نبي من أنبياء الله، كان صديقاً نبياً، رفعه الله مكاناً علياً. كان أول من خط بالقلم، وأول من خاط الثياب ولبس المخيط، وكان كثير الصدق والصبر.',
                quran: 'وَاذْكُرْ فِي الْكِتَابِ إِدْرِيسَ إِنَّهُ كَانَ صِدِّيقًا نَّبِيًّا * وَرَفَعْنَاهُ مَكَانًا عَلِيًّا'
            },
            
            // 3. قصة نوح عليه السلام
            {
                title: 'نوح عليه السلام',
                content: 'أول الرسل إلى أهل الأرض، لبث في قومه 950 سنة يدعوهم إلى توحيد الله، فلم يؤمن معه إلا قليل. أمره الله بصنع السفينة، وحمله فيها من كل زوجين اثنين، وأغرق الله الكافرين بالطوفان.',
                quran: 'قَالَ رَبِّ إِنِّي دَعَوْتُ قَوْمِي لَيْلًا وَنَهَارًا * فَلَمْ يَزِدْهُمْ دُعَائِي إِلَّا فِرَارًا'
            },
            
            // 4. قصة هود عليه السلام
            {
                title: 'هود عليه السلام',
                content: 'أرسل إلى قوم عاد الذين كانوا يسكنون الأحقاف، وكانوا أقوياء البنية، طغوا في البلاد وأكثروا فيها الفساد. دعاهم إلى عبادة الله وحده، فكذبوه فأهلكهم الله بريح صرصر عاتية.',
                quran: 'وَإِلَى عَادٍ أَخَاهُمْ هُودًا قَالَ يَا قَوْمِ اعْبُدُوا اللَّهَ مَا لَكُم مِّنْ إِلَهٍ غَيْرُهُ'
            },
            
            // 5. قصة صالح عليه السلام
            {
                title: 'صالح عليه السلام',
                content: 'أرسل إلى ثمود الذين كانوا يسكنون الحجر، وكانوا ينحتون بيوتاً من الجبال. آتاهم الله الناقة آية، فطلبوا منه أن يخرج لهم ناقة من الصخرة، ففعل، فعقروها فأهلكهم الله بالصيحة.',
                quran: 'يَا قَوْمِ هَذِهِ نَاقَةُ اللَّهِ لَكُمْ آيَةً فَذَرُوهَا تَأْكُلْ فِي أَرْضِ اللَّهِ'
            },
            
            // 6. قصة إبراهيم عليه السلام
            {
                title: 'إبراهيم عليه السلام',
                content: 'خليل الرحمن، حطم الأصنام ودعا قومه للتوحيد، فألقوه في النار فكانت برداً وسلاماً. ابتلي بذبح ابنه إسماعيل ففداه الله بذبح عظيم. بنى الكعبة مع إسماعيل، وهو أبو الأنبياء.',
                quran: 'وَإِذِ ابْتَلَى إِبْرَاهِيمَ رَبُّهُ بِكَلِمَاتٍ فَأَتَمَّهُنَّ'
            },
            
            // 7. قصة لوط عليه السلام
            {
                title: 'لوط عليه السلام',
                content: 'ابن أخي إبراهيم، أرسله الله إلى قوم سدوم الذين كانوا يأتون الفاحشة. دعاهم إلى عبادة الله وترك الفواحش، فكذبوه، فأهلكهم الله وأمطر عليهم حجارة من سجيل.',
                quran: 'وَلُوطًا إِذْ قَالَ لِقَوْمِهِ أَتَأْتُونَ الْفَاحِشَةَ مَا سَبَقَكُم بِهَا مِنْ أَحَدٍ مِّنَ الْعَالَمِينَ'
            },
            
            // 8. قصة إسماعيل عليه السلام
            {
                title: 'إسماعيل عليه السلام',
                content: 'ابن إبراهيم من هاجر، كان صادق الوعد، وأمر الله أباه بذبحه فاستسلم لأمر الله، ففداه الله بذبح عظيم. ساعد أباه في بناء الكعبة، وهو جد العرب المستعربة.',
                quran: 'وَاذْكُرْ فِي الْكِتَابِ إِسْمَاعِيلَ إِنَّهُ كَانَ صَادِقَ الْوَعْدِ وَكَانَ رَسُولًا نَّبِيًّا'
            },
            
            // 9. قصة إسحاق عليه السلام
            {
                title: 'إسحاق عليه السلام',
                content: 'ابن إبراهيم من سارة، بشره الله به على الكبر، وهو والد يعقوب وجد الأسباط. كان نبيّاً كريماً، بارك الله فيه وفي ذريته.',
                quran: 'فَبَشَّرْنَاهَا بِإِسْحَاقَ وَمِن وَرَاء إِسْحَاقَ يَعْقُوبَ'
            },
            
            // 10. قصة يعقوب عليه السلام
            {
                title: 'يعقوب عليه السلام',
                content: 'ابن إسحاق، ويعرف بإسرائيل، كان صابراً على البلاء، ابتلي بفقد ابنه يوسف فصبر حتى كاد أن يفقد بصره. جمع شمله بأولاده بعد سنوات من الفراق.',
                quran: 'إِذْ قَالَ لِأَبِيهِ وَقَوْمِهِ مَا تَعْبُدُونَ * قَالُوا نَعْبُدُ أَصْنَامًا فَنَظَلُّ لَهَا عَاكِفِينَ'
            },
            
            // 11. قصة يوسف عليه السلام
            {
                title: 'يوسف عليه السلام',
                content: 'ابن يعقوب، رأى رؤيا فقصها على أبيه، حسده إخوته فألقوه في الجب، فالتقطه السيارة وباعوه في مصر. ابتلي في امرأة العزيز فصبر، فجعله الله عزيز مصر بعد السجن.',
                quran: 'إِذْ قَالَ يُوسُفُ لِأَبِيهِ يَا أَبَتِ إِنِّي رَأَيْتُ أَحَدَ عَشَرَ كَوْكَبًا وَالشَّمْسَ وَالْقَمَرَ رَأَيْتُهُمْ لِي سَاجِدِينَ'
            },
            
            // 12. قصة أيوب عليه السلام
            {
                title: 'أيوب عليه السلام',
                content: 'كان ذا مال وولد، فابتلي في جسده وماله وولده، فصبر أحسن الصبر، وقال: "مسني الضر وأنت أرحم الراحمين"، ففرج الله كربه وأخلفه خيراً مما كان.',
                quran: 'وَأَيُّوبَ إِذْ نَادَى رَبَّهُ أَنِّي مَسَّنِيَ الضُّرُّ وَأَنتَ أَرْحَمُ الرَّاحِمِينَ'
            },
            
            // 13. قصة شعيب عليه السلام
            {
                title: 'شعيب عليه السلام',
                content: 'أرسل إلى أهل مدين، كانوا ينقصون المكيال والميزان ويفسدون في الأرض، دعاهم إلى التوحيد وإيفاء الكيل والميزان، فكذبوه، فأهلكهم الله بعذاب يوم الظلة.',
                quran: 'وَإِلَى مَدْيَنَ أَخَاهُمْ شُعَيْبًا قَالَ يَا قَوْمِ اعْبُدُوا اللَّهَ مَا لَكُم مِّنْ إِلَهٍ غَيْرُهُ'
            },
            
            // 14. قصة موسى عليه السلام
            {
                title: 'موسى عليه السلام',
                content: 'كليم الله، أرسله إلى فرعون بآيات بينات، فاستكبر فرعون وجمع السحرة، فقلب الله العصا حية وأيد موسى بيد بيضاء للمبصرين. فلق الله له البحر فكان كل فرق كالطود العظيم، وأنزل عليه التوراة.',
                quran: 'وَكَلَّمَ اللَّهُ مُوسَى تَكْلِيمًا'
            },
            
            // 15. قصة هارون عليه السلام
            {
                title: 'هارون عليه السلام',
                content: 'أخو موسى، أرسله الله معه ليكون عوناً له، كان فصيح اللسان، خلّفه موسى في قومه عندما ذهب للميقات، ودعاهم إلى عبادة الله.',
                quran: 'وَاجْعَل لِّي وَزِيرًا مِّنْ أَهْلِي * هَارُونَ أَخِي'
            },
            
            // 16. قصة داود عليه السلام
            {
                title: 'داود عليه السلام',
                content: 'ملك صالح ونبي، آتاه الله الحكمة والملك، وسخر له الجبال والطير يسبحن معه، وألان له الحديد، وآتاه الزبور، وكان يصوم يوماً ويفطر يوماً.',
                quran: 'وَآتَيْنَا دَاوُودَ زَبُورًا'
            },
            
            // 17. قصة سليمان عليه السلام
            {
                title: 'سليمان عليه السلام',
                content: 'ابن داود، ورث ملك أبيه، وسخر الله له الرياح والجن والإنس والطير، كان يفهم منطق النمل والطيور، وآتاه الله ملكاً لا ينبغي لأحد من بعده.',
                quran: 'وَوَرِثَ سُلَيْمَانُ دَاوُودَ وَقَالَ يَا أَيُّهَا النَّاسُ عُلِّمْنَا مَنطِقَ الطَّيْرِ'
            },
            
            // 18. قصة إلياس عليه السلام
            {
                title: 'إلياس عليه السلام',
                content: 'نبي من أنبياء بني إسرائيل، أرسله الله إلى قوم يعبدون صنماً اسمه "بعل"، فدعاهم إلى عبادة الله وحده، فكذبوه وأهلكهم الله.',
                quran: 'وَإِنَّ إِلْيَاسَ لَمِنَ الْمُرْسَلِينَ * إِذْ قَالَ لِقَوْمِهِ أَلَا تَتَّقُونَ'
            },
            
            // 19. قصة اليسع عليه السلام
            {
                title: 'اليسع عليه السلام',
                content: 'نبي من أنبياء بني إسرائيل، خلف إلياس في الدعوة إلى الله، كان صديقاً نبياً، ورد ذكره في القرآن مع الأنبياء.',
                quran: 'وَاذْكُرْ إِسْمَاعِيلَ وَالْيَسَعَ وَذَا الْكِفْلِ وَكُلٌّ مِّنَ الْأَخْيَارِ'
            },
            
            // 20. قصة ذو الكفل عليه السلام
            {
                title: 'ذو الكفل عليه السلام',
                content: 'نبي من أنبياء بني إسرائيل، قيل إنه ابن أيوب، وكان صابراً على القيام بأمر الله، ورد ذكره في القرآن مع الأنبياء.',
                quran: 'وَاذْكُرْ إِسْمَاعِيلَ وَالْيَسَعَ وَذَا الْكِفْلِ وَكُلٌّ مِّنَ الْأَخْيَارِ'
            },
            
            // 21. قصة يونس عليه السلام
            {
                title: 'يونس عليه السلام',
                content: 'صاحب الحوت، أرسل إلى قوم نينوى، فلما كذبوه خرج مغاضباً، فالتقمه الحوت، فنادى في الظلمات "لا إله إلا أنت سبحانك إني كنت من الظالمين"، فاستجاب الله له ونجاه.',
                quran: 'وَذَا النُّونِ إِذ ذَّهَبَ مُغَاضِبًا فَظَنَّ أَن لَّن نَّقْدِرَ عَلَيْهِ فَنَادَى فِي الظُّلُمَاتِ'
            },
            
            // 22. قصة زكريا عليه السلام
            {
                title: 'زكريا عليه السلام',
                content: 'نبي من بني إسرائيل، كان كافلاً مريم، دعا ربه أن يرزقه ولداً على الكبر، فبشره الله بيحيى، وكان من الصالحين.',
                quran: 'هُنَالِكَ دَعَا زَكَرِيَّا رَبَّهُ قَالَ رَبِّ هَبْ لِي مِن لَّدُنكَ ذُرِّيَّةً طَيِّبَةً'
            },
            
            // 23. قصة يحيى عليه السلام
            {
                title: 'يحيى عليه السلام',
                content: 'ابن زكريا، آتاه الله الحكمة صبياً، وكان حصوراً لا يأتي النساء، وكان براً بوالديه، واستشهد في سبيل الله.',
                quran: 'يَا يَحْيَى خُذِ الْكِتَابَ بِقُوَّةٍ وَآتَيْنَاهُ الْحُكْمَ صَبِيًّا'
            },
            
            // 24. قصة عيسى عليه السلام
            {
                title: 'عيسى عليه السلام',
                content: 'ابن مريم، كلمة الله ألقاها إلى مريم، آتاه الله البينات وأيده بروح القدس، فكان يكلم الناس في المهد كهلاً، ويبرئ الأكمه والأبرص ويحيي الموتى بإذن الله، ورفعه الله إليه.',
                quran: 'إِذْ قَالَتِ الْمَلَائِكَةُ يَا مَرْيَمُ إِنَّ اللَّهَ يُبَشِّرُكِ بِكَلِمَةٍ مِّنْهُ اسْمُهُ الْمَسِيحُ عِيسَى ابْنُ مَرْيَمَ'
            },
            
            // 25. قصة محمد ﷺ
            {
                title: 'محمد ﷺ',
                content: 'خاتم الأنبياء والمرسلين، أرسله الله رحمة للعالمين، ولد في مكة، نزل عليه القرآن، هاجر إلى المدينة، فتح مكة، ونشر الإسلام في الجزيرة العربية، وتوفي بعد أن أكمل الله به الدين.',
                quran: 'وَمَا أَرْسَلْنَاكَ إِلَّا رَحْمَةً لِّلْعَالَمِينَ'
            }
        ],
        
        current: 0,

        load() {
            this.current = parseInt(localStorage.getItem('story_index')) || 0;
            this.display();
        },

        save() {
            localStorage.setItem('story_index', this.current);
        },

        display() {
            const el = document.getElementById('storyText');
            const prog = document.getElementById('storyProgress');
            
            if (el) {
                const story = this.stories[this.current];
                el.innerHTML = `
                    <div style="margin-bottom: 20px;">
                        <span style="background: var(--secondary); color: var(--darker); padding: 6px 16px; border-radius: 50px; font-size: 14px; font-weight: bold;">
                            قصة ${this.current + 1} من ${this.stories.length}
                        </span>
                    </div>
                    <h3 style="color: #fbbf24; margin-bottom: 16px; font-size: 24px; font-weight: bold; border-right: 4px solid #fbbf24; padding-right: 12px;">
                        ${story.title}
                    </h3>
                    <p style="line-height: 1.9; font-size: 16px; color: #e2e8f0; margin-bottom: 20px;">
                        ${story.content}
                    </p>
                    <div style="background: rgba(251,191,36,0.1); padding: 16px; border-radius: 16px; border-right: 4px solid #fbbf24;">
                        <span style="color: #fbbf24; font-weight: bold; display: block; margin-bottom: 8px;">📖 من القرآن الكريم:</span>
                        <span style="color: #e2e8f0; font-style: italic;">"${story.quran}"</span>
                    </div>
                `;
            }
            if (prog) prog.innerHTML = `${this.current + 1}/${this.stories.length}`;
        },

        next() {
            this.current = (this.current + 1) % this.stories.length;
            this.save();
            this.display();
        },

        previous() {
            this.current = (this.current - 1 + this.stories.length) % this.stories.length;
            this.save();
            this.display();
        },

        random() {
            this.current = Math.floor(Math.random() * this.stories.length);
            this.save();
            this.display();
        }
    };

    // ================================================
    // ربط المتغيرات العامة
    // ================================================
    window.QuranApp = QuranApp;
    window.DuaApp = DuaApp;
    window.NawafilApp = NawafilApp;
    window.TasbihApp = TasbihApp;
    window.StoriesApp = StoriesApp;
    window.PrayerTimesApp = PrayerTimesApp;
    window.Navigation = Navigation;

    // ================================================
    // بدء التطبيق
    // ================================================
    function initApp() {
        console.log('🚀 بدء تشغيل التطبيق...');
        
        removeLoadingScreen();
        
        QuranApp.load();
        DuaApp.load();
        NawafilApp.load();
        TasbihApp.load();
        StoriesApp.load();
        
        Navigation.init();
        PrayerTimesApp.init(); // تشغيل نظام أوقات الصلاة
        
        console.log('✅ التطبيق جاهز للاستخدام');
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initApp);
    } else {
        initApp();
    }

})();