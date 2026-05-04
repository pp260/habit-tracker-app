const ComponentFunction = function () {
  const React = require('react');
  const { useState, useEffect, useCallback, useMemo, useContext, createContext } = React;
  const { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Modal, Alert, Switch, Dimensions, Platform, StatusBar } = require('react-native');
  const { MaterialIcons } = require('@expo/vector-icons');
  const { NavigationContainer } = require('@react-navigation/native');
  const { createBottomTabNavigator } = require('@react-navigation/bottom-tabs');
  const { createStackNavigator } = require('@react-navigation/stack');
  const { GestureHandlerRootView } = require('react-native-gesture-handler');
  const { SafeAreaProvider, useSafeAreaInsets } = require('react-native-safe-area-context');

  const PRIMARY = '#0F766E';
  const ACCENT = '#F59E0B';

  const COLORS = ['#0F766E', '#2563EB', '#EA580C', '#4F46E5', '#D97706', '#059669', '#DC2626', '#7C3AED'];
  const ICONS = ['star', 'fitness-center', 'book', 'local-dining', 'directions-run', 'self-improvement', 'water-drop', 'nights-stay'];

  const Tab = createBottomTabNavigator();
  const Stack = createStackNavigator();

  // @section:ThemeContext @depends:[]
  const ThemeContext = createContext(null);

  const lightColors = {
    primary: PRIMARY,
    accent: ACCENT,
    background: '#F6F1E8',
    card: '#FFFDF8',
    textPrimary: '#1F2937',
    textSecondary: '#6B7280',
    border: '#E7E1D7',
    success: '#10B981',
    error: '#EF4444',
    warning: '#F59E0B',
  };

  const darkColors = {
    primary: PRIMARY,
    accent: ACCENT,
    background: '#0B1220',
    card: '#111B2E',
    textPrimary: '#F8FAFC',
    textSecondary: '#94A3B8',
    border: '#23314A',
    success: '#10B981',
    error: '#EF4444',
    warning: '#F59E0B',
  };

  const ThemeProvider = function (props) {
    const darkModeState = useState(false);
    const darkMode = darkModeState[0];
    const setDarkMode = darkModeState[1];

    const toggle = useCallback(function () {
      setDarkMode(function (prev) { return !prev; });
    }, []);

    const colors = darkMode ? darkColors : lightColors;

    return React.createElement(ThemeContext.Provider, { testID: 'Provider-1', value: { colors: colors, darkMode: darkMode, toggle: toggle } }, props.children);
  };

  const useTheme = function () { return useContext(ThemeContext); };
  // @end:ThemeContext

  // @section:helpers @depends:[]
  function todayStr() {
    const d = new Date();
    const pad = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function dateStr(daysAgo) {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    const pad = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function getLast7() {
    return Array.from({ length: 7 }, function (_, i) { return dateStr(6 - i); });
  }

  function getLast30() {
    return Array.from({ length: 30 }, function (_, i) { return dateStr(29 - i); });
  }

  function isDoneToday(completions, habitId) {
    const today = todayStr();
    return completions.some(function (c) { return c.habitId === habitId && c.date === today; });
  }

  function calcStreak(completions, habitId) {
    const dates = completions
      .filter(function (c) { return c.habitId === habitId; })
      .map(function (c) { return c.date; })
      .sort()
      .reverse();

    if (!dates.length) return { current: 0, longest: 0 };

    let longest = 1, streak = 1;
    for (let i = 1; i < dates.length; i++) {
      const diff = (new Date(dates[i - 1]) - new Date(dates[i])) / 86400000;
      if (diff === 1) {
        streak++;
        if (streak > longest) longest = streak;
      } else {
        streak = 1;
      }
    }

    const today = todayStr();
    const yesterday = dateStr(1);
    let current = 0;

    if (dates[0] === today || dates[0] === yesterday) {
      current = 1;
      for (let i = 1; i < dates.length; i++) {
        const diff = (new Date(dates[i - 1]) - new Date(dates[i])) / 86400000;
        if (diff === 1) current++;
        else break;
      }
    }

    return { current: current, longest: longest };
  }
  // @end:helpers

  // @section:store @depends:[]
  let _habits = [];
  let _completions = [];
  let _listeners = [];

  const store = {
    getHabits: function () { return _habits; },
    getCompletions: function () { return _completions; },

    addHabit: function (habit) {
      _habits = _habits.concat([Object.assign({}, habit, { id: Date.now().toString() })]);
      store.notify();
    },

    deleteHabit: function (id) {
      _habits = _habits.filter(function (h) { return h.id !== id; });
      _completions = _completions.filter(function (c) { return c.habitId !== id; });
      store.notify();
    },

    toggleCompletion: function (habitId) {
      const today = todayStr();
      const existing = _completions.find(function (c) { return c.habitId === habitId && c.date === today; });
      if (existing) {
        _completions = _completions.filter(function (c) { return c.id !== existing.id; });
      } else {
        _completions = _completions.concat([{ id: Date.now().toString(), habitId: habitId, date: today }]);
      }
      store.notify();
    },

    subscribe: function (fn) {
      _listeners = _listeners.concat([fn]);
      return function () { _listeners = _listeners.filter(function (l) { return l !== fn; }); };
    },

    notify: function () {
      _listeners.forEach(function (fn) { fn(); });
    },
  };

  function useStore() {
    const forceRenderState = useState(0);
    const forceRender = forceRenderState[1];

    useEffect(function () {
      return store.subscribe(function () { forceRender(function (n) { return n + 1; }); });
    }, []);

    return {
      habits: store.getHabits(),
      completions: store.getCompletions(),
    };
  }
  // @end:store

  // @section:Label @depends:[styles]
  function Label(props) {
    const colors = props.colors;
    return React.createElement(Text, { testID: 'Text-1', style: [s.label, { color: colors.textSecondary }] }, props.children);
  }
  // @end:Label

  // @section:AddHabitModal @depends:[ThemeContext,styles,Label]
  function AddHabitModal(props) {
    const visible = props.visible;
    const onClose = props.onClose;
    const themeContext = useTheme();
    const colors = themeContext.colors;
    const insets = useSafeAreaInsets();

    const nameState = useState('');
    const name = nameState[0];
    const setName = nameState[1];

    const descState = useState('');
    const desc = descState[0];
    const setDesc = descState[1];

    const colorState = useState(COLORS[0]);
    const color = colorState[0];
    const setColor = colorState[1];

    const iconState = useState(ICONS[0]);
    const icon = iconState[0];
    const setIcon = iconState[1];

    const reset = function () {
      setName('');
      setDesc('');
      setColor(COLORS[0]);
      setIcon(ICONS[0]);
    };

    const handleSave = function () {
      if (!name.trim()) {
        if (Platform.OS === 'web') {
          window.alert('Missing name\nGive your habit a name first.');
        } else {
          Alert.alert('Missing name', 'Give your habit a name first.');
        }
        return;
      }
      store.addHabit({ name: name.trim(), description: desc.trim(), color: color, icon: icon });
      reset();
      onClose();
    };

    const handleClose = function () { reset(); onClose(); };

    return React.createElement(Modal, { testID: 'Modal-1', visible: visible, animationType: 'slide', transparent: true, onRequestClose: handleClose },
      React.createElement(View, { testID: 'View-1', style: [s.modalOverlay, { paddingTop: insets.top }], componentId: 'add-habit-overlay' },
        React.createElement(View, { testID: 'View-2', style: [s.modalSheet, { backgroundColor: colors.card, paddingBottom: insets.bottom + 24 }], componentId: 'add-habit-sheet' },
          React.createElement(View, { testID: 'View-3', style: s.modalHeader, componentId: 'add-habit-header' },
            React.createElement(Text, { testID: 'Text-2', style: [s.modalTitle, { color: colors.textPrimary }], componentId: 'add-habit-title' }, 'New Habit'),
            React.createElement(TouchableOpacity, { testID: 'TouchableOpacity-1', onPress: handleClose, componentId: 'add-habit-close' },
              React.createElement(MaterialIcons, { testID: 'MaterialIcons-1', name: 'close', size: 24, color: colors.textSecondary })
            )
          ),

          React.createElement(Label, { testID: 'Label-1', colors: colors }, 'Habit Name'),
          React.createElement(TextInput, {
            testID: 'TextInput-1', value: name,
            onChangeText: setName,
            placeholder: 'e.g. Morning Run',
            placeholderTextColor: colors.textSecondary,
            autoCapitalize: 'sentences',
            style: [s.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }],
            componentId: 'add-habit-name-input'
          }),

          React.createElement(Label, { testID: 'Label-2', colors: colors }, 'Description (optional)'),
          React.createElement(TextInput, {
            testID: 'TextInput-2', value: desc,
            onChangeText: setDesc,
            placeholder: 'What\'s this habit about?',
            placeholderTextColor: colors.textSecondary,
            multiline: true,
            numberOfLines: 3,
            textAlignVertical: 'top',
            style: [s.input, s.inputTall, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }],
            componentId: 'add-habit-desc-input'
          }),

          React.createElement(Label, { testID: 'Label-3', colors: colors }, 'Color'),
          React.createElement(View, { testID: 'View-4', style: s.swatchRow, componentId: 'add-habit-color-row' },
            COLORS.map(function (c) {
              return React.createElement(TouchableOpacity, {
                testID: 'TouchableOpacity-2', key: c,
                onPress: function () { setColor(c); },
                style: [s.swatch, { backgroundColor: c, borderWidth: color === c ? 3 : 0, borderColor: colors.textPrimary }],
                componentId: 'color-swatch-' + c
              },
                color === c ? React.createElement(MaterialIcons, { testID: 'MaterialIcons-2', name: 'check', size: 14, color: '#fff' }) : null
              );
            })
          ),

          React.createElement(Label, { testID: 'Label-4', colors: colors }, 'Icon'),
          React.createElement(View, { testID: 'View-5', style: s.iconRow, componentId: 'add-habit-icon-row' },
            ICONS.map(function (ic) {
              return React.createElement(TouchableOpacity, {
                testID: 'TouchableOpacity-3', key: ic,
                onPress: function () { setIcon(ic); },
                style: [s.iconBtn, { backgroundColor: icon === ic ? color : colors.background, borderColor: icon === ic ? color : colors.border }],
                componentId: 'icon-btn-' + ic
              },
                React.createElement(MaterialIcons, { testID: 'MaterialIcons-3', name: ic, size: 22, color: icon === ic ? '#fff' : colors.textSecondary })
              );
            })
          ),

          React.createElement(TouchableOpacity, { testID: 'TouchableOpacity-4', onPress: handleSave, style: [s.saveBtn, { backgroundColor: PRIMARY }], componentId: 'add-habit-save' },
            React.createElement(Text, { testID: 'Text-3', style: s.saveBtnText }, 'Add Habit')
          )
        )
      )
    );
  }
  // @end:AddHabitModal

  // @section:DeleteModal @depends:[ThemeContext,styles]
  function DeleteModal(props) {
    const habit = props.habit;
    const onCancel = props.onCancel;
    const onConfirm = props.onConfirm;
    const themeContext = useTheme();
    const colors = themeContext.colors;
    const insets = useSafeAreaInsets();

    return React.createElement(Modal, { testID: 'Modal-2', visible: !!habit, animationType: 'fade', transparent: true, onRequestClose: onCancel },
      React.createElement(View, { testID: 'View-6', style: [s.modalOverlay, s.centered, { paddingTop: insets.top }], componentId: 'delete-overlay' },
        React.createElement(View, { testID: 'View-7', style: [s.deleteCard, { backgroundColor: colors.card, paddingBottom: insets.bottom + 4 }], componentId: 'delete-card' },
          React.createElement(View, { testID: 'View-8', style: s.deleteIcon, componentId: 'delete-icon' },
            React.createElement(MaterialIcons, { testID: 'MaterialIcons-4', name: 'delete-outline', size: 30, color: '#EF4444' })
          ),
          React.createElement(Text, { testID: 'Text-4', style: [s.deleteTitle, { color: colors.textPrimary }], componentId: 'delete-title' }, 'Delete Habit'),
          React.createElement(Text, { testID: 'Text-5', style: [s.deleteBody, { color: colors.textSecondary }], componentId: 'delete-body' },
            'Delete "' + (habit ? habit.name : '') + '"? All your progress will be gone.'
          ),
          React.createElement(View, { testID: 'View-9', style: s.deleteRow, componentId: 'delete-buttons' },
            React.createElement(TouchableOpacity, { testID: 'TouchableOpacity-5', onPress: onCancel, style: [s.deleteBtn, { backgroundColor: colors.background, borderColor: colors.border }], componentId: 'delete-cancel' },
              React.createElement(Text, { testID: 'Text-6', style: { color: colors.textSecondary, fontWeight: '600' } }, 'Cancel')
            ),
            React.createElement(TouchableOpacity, { testID: 'TouchableOpacity-6', onPress: onConfirm, style: [s.deleteBtn, { backgroundColor: '#EF4444', borderColor: '#EF4444' }], componentId: 'delete-confirm' },
              React.createElement(Text, { testID: 'Text-7', style: { color: '#fff', fontWeight: '700' } }, 'Delete')
            )
          )
        )
      )
    );
  }
  // @end:DeleteModal

  // @section:HabitCard @depends:[ThemeContext,styles]
  function HabitCard(props) {
    const habit = props.habit;
    const completions = props.completions;
    const onToggle = props.onToggle;
    const onPress = props.onPress;
    const onLongPress = props.onLongPress;
    const themeContext = useTheme();
    const colors = themeContext.colors;

    const done = isDoneToday(completions, habit.id);
    const streakData = calcStreak(completions, habit.id);
    const current = streakData.current;
    const last7 = getLast7();
    const accentColor = habit.color || PRIMARY;

    return React.createElement(TouchableOpacity, {
      testID: 'TouchableOpacity-7', onPress: onPress,
      onLongPress: onLongPress,
      activeOpacity: 0.85,
      style: [s.card, { backgroundColor: colors.card, borderLeftColor: accentColor }],
      componentId: 'habit-card-' + habit.id
    },
      React.createElement(View, { testID: 'View-10', style: s.cardRow, componentId: 'habit-card-row-' + habit.id },
        React.createElement(View, { testID: 'View-11', style: [s.iconBadge, { backgroundColor: accentColor + '22' }], componentId: 'habit-icon-badge-' + habit.id },
          React.createElement(MaterialIcons, { testID: 'MaterialIcons-5', name: habit.icon || 'star', size: 24, color: accentColor })
        ),

        React.createElement(View, { testID: 'View-12', style: { flex: 1 }, componentId: 'habit-text-' + habit.id },
          React.createElement(Text, { testID: 'Text-8', style: [s.cardName, { color: colors.textPrimary }], numberOfLines: 1, componentId: 'habit-name-' + habit.id }, habit.name),
          habit.description ? React.createElement(Text, { testID: 'Text-9', style: [s.cardDesc, { color: colors.textSecondary }], numberOfLines: 1, componentId: 'habit-desc-' + habit.id }, habit.description) : null
        ),

        React.createElement(TouchableOpacity, {
          testID: 'TouchableOpacity-8', onPress: function () { onToggle(habit.id); },
          style: [s.checkBtn, { borderColor: done ? accentColor : colors.border, backgroundColor: done ? accentColor : 'transparent' }],
          componentId: 'habit-check-' + habit.id
        },
          done ? React.createElement(MaterialIcons, { testID: 'MaterialIcons-6', name: 'check', size: 22, color: '#fff' }) : null
        )
      ),

      React.createElement(View, { testID: 'View-13', style: s.cardFooter, componentId: 'habit-footer-' + habit.id },
        React.createElement(View, { testID: 'View-14', style: s.streakBadge, componentId: 'habit-streak-' + habit.id },
          React.createElement(MaterialIcons, { testID: 'MaterialIcons-7', name: 'local-fire-department', size: 15, color: current > 0 ? '#F59E0B' : colors.textSecondary }),
          React.createElement(Text, { testID: 'Text-10', style: [s.streakText, { color: current > 0 ? '#F59E0B' : colors.textSecondary }], componentId: 'streak-text-' + habit.id }, current + ' day streak')
        ),

        React.createElement(View, { testID: 'View-15', style: { flexDirection: 'row' }, componentId: 'habit-dots-' + habit.id },
          last7.map(function (date) {
            const filled = completions.some(function (c) { return c.habitId === habit.id && c.date === date; });
            return React.createElement(View, {
              testID: 'View-16', key: date,
              style: [s.dot, { backgroundColor: filled ? accentColor : colors.border }],
              componentId: 'dot-' + habit.id + '-' + date
            });
          })
        )
      )
    );
  }
  // @end:HabitCard

  // @section:HomeScreen @depends:[ThemeContext,styles,HabitCard,AddHabitModal,DeleteModal,store]
  function HomeScreen(props) {
    const navigation = props.navigation;
    const themeContext = useTheme();
    const colors = themeContext.colors;
    const insets = useSafeAreaInsets();
    const storeData = useStore();
    const habits = storeData.habits;
    const completions = storeData.completions;

    const showAddState = useState(false);
    const showAdd = showAddState[0];
    const setShowAdd = showAddState[1];

    const deleteTargetState = useState(null);
    const deleteTarget = deleteTargetState[0];
    const setDeleteTarget = deleteTargetState[1];

    const doneCount = habits.filter(function (h) { return isDoneToday(completions, h.id); }).length;
    const progress = habits.length > 0 ? doneCount / habits.length : 0;

    const today = new Date();
    const dayLabel = today.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });

    return React.createElement(View, { testID: 'View-17', style: [s.screen, { backgroundColor: colors.background }], componentId: 'home-screen' },
      React.createElement(ScrollView, {
        testID: 'ScrollView-1', contentContainerStyle: { paddingTop: insets.top + 16, paddingBottom: 120, paddingHorizontal: 20 },
        showsVerticalScrollIndicator: false,
        componentId: 'home-scroll'
      },
        React.createElement(View, { testID: 'View-18', style: { marginBottom: 24 }, componentId: 'home-header' },
          React.createElement(Text, { testID: 'Text-11', style: [s.dateLabel, { color: colors.textSecondary }], componentId: 'home-date' }, dayLabel),
          React.createElement(Text, { testID: 'Text-12', style: [s.screenTitle, { color: colors.textPrimary }], componentId: 'home-title' }, 'My Habits')
        ),

        habits.length > 0 ? React.createElement(View, { testID: 'View-19', style: [s.progressCard, { backgroundColor: colors.card }], componentId: 'home-progress-card' },
          React.createElement(View, { testID: 'View-20', style: s.progressTop, componentId: 'progress-top' },
            React.createElement(View, { testID: 'View-21', componentId: 'progress-info' },
              React.createElement(Text, { testID: 'Text-13', style: [s.progressLabel, { color: colors.textSecondary }], componentId: 'progress-label' }, 'Today\'s Progress'),
              React.createElement(Text, { testID: 'Text-14', style: [s.progressCount, { color: colors.textPrimary }], componentId: 'progress-count' }, doneCount + ' / ' + habits.length)
            ),
            React.createElement(View, { testID: 'View-22', style: [s.progressIcon, { backgroundColor: progress === 1 ? '#D1FAE5' : PRIMARY + '18' }], componentId: 'progress-icon' },
              React.createElement(MaterialIcons, { testID: 'MaterialIcons-8', name: progress === 1 ? 'emoji-events' : 'track-changes', size: 26, color: progress === 1 ? '#10B981' : PRIMARY })
            )
          ),

          React.createElement(View, { testID: 'View-23', style: [s.progressTrack, { backgroundColor: colors.border }], componentId: 'progress-track' },
            React.createElement(View, { testID: 'View-24', style: [s.progressFill, { width: (progress * 100) + '%', backgroundColor: progress === 1 ? '#10B981' : PRIMARY }], componentId: 'progress-fill' })
          ),

          progress === 1 ? React.createElement(Text, { testID: 'Text-15', style: s.allDoneText, componentId: 'all-done-text' }, '🎉 All habits done for today!') : null
        ) : null,

        habits.length === 0 ? React.createElement(View, { testID: 'View-25', style: s.emptyState, componentId: 'empty-state' },
          React.createElement(View, { testID: 'View-26', style: [s.emptyIcon, { backgroundColor: PRIMARY + '15' }], componentId: 'empty-icon' },
            React.createElement(MaterialIcons, { testID: 'MaterialIcons-9', name: 'auto-awesome', size: 44, color: PRIMARY })
          ),
          React.createElement(Text, { testID: 'Text-16', style: [s.emptyTitle, { color: colors.textPrimary }], componentId: 'empty-title' }, 'No habits yet'),
          React.createElement(Text, { testID: 'Text-17', style: [s.emptySubtitle, { color: colors.textSecondary }], componentId: 'empty-subtitle' }, 'Tap the + button to add your first one')
        ) : React.createElement(View, { testID: 'View-27', componentId: 'habits-list' },
          habits.map(function (habit) {
            return React.createElement(HabitCard, {
              testID: 'HabitCard-1', key: habit.id,
              habit: habit,
              completions: completions,
              onToggle: function () { store.toggleCompletion(habit.id); },
              onPress: function () { navigation.push('Detail', { habitId: habit.id }); },
              onLongPress: function () { setDeleteTarget(habit); },
              componentId: 'habit-card-wrapper-' + habit.id
            });
          })
        )
      ),

      React.createElement(TouchableOpacity, {
        testID: 'TouchableOpacity-9', onPress: function () { setShowAdd(true); },
        style: [s.fab, { backgroundColor: PRIMARY, bottom: 80 + insets.bottom }],
        componentId: 'home-fab'
      },
        React.createElement(MaterialIcons, { testID: 'MaterialIcons-10', name: 'add', size: 28, color: '#fff' })
      ),

      React.createElement(AddHabitModal, { testID: 'AddHabitModal-1', visible: showAdd, onClose: function () { setShowAdd(false); }, componentId: 'add-habit-modal' }),

      React.createElement(DeleteModal, {
        testID: 'DeleteModal-1', habit: deleteTarget,
        onCancel: function () { setDeleteTarget(null); },
        onConfirm: function () { store.deleteHabit(deleteTarget.id); setDeleteTarget(null); },
        componentId: 'delete-modal'
      })
    );
  }
  // @end:HomeScreen

  // @section:DetailScreen @depends:[ThemeContext,styles]
  function DetailScreen(props) {
    const navigation = props.navigation;
    const route = props.route;
    const themeContext = useTheme();
    const colors = themeContext.colors;
    const insets = useSafeAreaInsets();
    const storeData = useStore();
    const habits = storeData.habits;
    const completions = storeData.completions;

    const habit = habits.find(function (h) { return h.id === (route.params && route.params.habitId); });
    const accentColor = habit ? (habit.color || PRIMARY) : PRIMARY;

    if (!habit) {
      return React.createElement(View, { testID: 'View-28', style: [s.screen, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }], componentId: 'detail-not-found' },
        React.createElement(Text, { testID: 'Text-18', style: { color: colors.textSecondary }, componentId: 'detail-not-found-text' }, 'Habit not found')
      );
    }

    const streakData = calcStreak(completions, habit.id);
    const current = streakData.current;
    const longest = streakData.longest;
    const totalDays = completions.filter(function (c) { return c.habitId === habit.id; }).length;
    const doneToday = isDoneToday(completions, habit.id);
    const today = todayStr();
    const last30 = getLast30();

    const screenW = Dimensions.get('window').width - 40;
    const dotSize = Math.floor((screenW - 5 * 6) / 7);

    return React.createElement(View, { testID: 'View-29', style: [s.screen, { backgroundColor: colors.background }], componentId: 'detail-screen' },
      React.createElement(View, { testID: 'View-30', style: [s.detailHeader, { paddingTop: insets.top + 12, backgroundColor: colors.card }], componentId: 'detail-header' },
        React.createElement(TouchableOpacity, {
          testID: 'TouchableOpacity-10', onPress: function () { navigation.goBack(); },
          style: [s.backBtn, { backgroundColor: colors.background }],
          componentId: 'detail-back'
        },
          React.createElement(MaterialIcons, { testID: 'MaterialIcons-11', name: 'arrow-back', size: 22, color: colors.textPrimary })
        ),
        React.createElement(View, { testID: 'View-31', style: [s.iconBadge, { backgroundColor: accentColor + '22', marginRight: 12 }], componentId: 'detail-icon' },
          React.createElement(MaterialIcons, { testID: 'MaterialIcons-12', name: habit.icon || 'star', size: 22, color: accentColor })
        ),
        React.createElement(View, { testID: 'View-32', style: { flex: 1 }, componentId: 'detail-title-section' },
          React.createElement(Text, { testID: 'Text-19', style: [s.cardName, { color: colors.textPrimary }], numberOfLines: 1, componentId: 'detail-title' }, habit.name),
          habit.description ? React.createElement(Text, { testID: 'Text-20', style: [s.cardDesc, { color: colors.textSecondary }], numberOfLines: 1, componentId: 'detail-desc' }, habit.description) : null
        )
      ),

      React.createElement(ScrollView, {
        testID: 'ScrollView-2', contentContainerStyle: { padding: 20, paddingBottom: insets.bottom + 20 },
        showsVerticalScrollIndicator: false,
        componentId: 'detail-scroll'
      },
        React.createElement(TouchableOpacity, {
          testID: 'TouchableOpacity-11', onPress: function () { store.toggleCompletion(habit.id); },
          style: [s.toggleBtn, { backgroundColor: doneToday ? accentColor : colors.card, borderColor: colors.border, borderWidth: doneToday ? 0 : 1.5 }],
          componentId: 'detail-toggle'
        },
          React.createElement(View, { testID: 'View-33', componentId: 'toggle-text-section' },
            React.createElement(Text, { testID: 'Text-21', style: [s.toggleTitle, { color: doneToday ? '#fff' : colors.textPrimary }], componentId: 'toggle-title' }, doneToday ? '✅ Done for today!' : 'Mark as done today'),
            React.createElement(Text, { testID: 'Text-22', style: { fontSize: 13, color: doneToday ? 'rgba(255,255,255,0.8)' : colors.textSecondary }, componentId: 'toggle-subtitle' }, doneToday ? 'Tap to undo' : 'Keep the streak going!')
          ),
          React.createElement(View, { testID: 'View-34', style: [s.toggleCircle, { backgroundColor: doneToday ? 'rgba(255,255,255,0.2)' : accentColor + '15' }], componentId: 'toggle-circle' },
            React.createElement(MaterialIcons, { testID: 'MaterialIcons-13', name: doneToday ? 'check-circle' : 'radio-button-unchecked', size: 28, color: doneToday ? '#fff' : accentColor })
          )
        ),

        React.createElement(View, { testID: 'View-35', style: s.statsRow, componentId: 'detail-stats' },
          React.createElement(View, { testID: 'View-36', style: [s.statCard, { backgroundColor: colors.card }], componentId: 'stat-current' },
            React.createElement(MaterialIcons, { testID: 'MaterialIcons-14', name: 'local-fire-department', size: 26, color: '#F59E0B' }),
            React.createElement(Text, { testID: 'Text-23', style: [s.statValue, { color: colors.textPrimary }], componentId: 'stat-current-value' }, current.toString()),
            React.createElement(Text, { testID: 'Text-24', style: [s.statLabel, { color: colors.textSecondary }], componentId: 'stat-current-label' }, 'CURRENT STREAK')
          ),
          React.createElement(View, { testID: 'View-37', style: [s.statCard, { backgroundColor: colors.card }], componentId: 'stat-best' },
            React.createElement(MaterialIcons, { testID: 'MaterialIcons-15', name: 'emoji-events', size: 26, color: ACCENT }),
            React.createElement(Text, { testID: 'Text-25', style: [s.statValue, { color: colors.textPrimary }], componentId: 'stat-best-value' }, longest.toString()),
            React.createElement(Text, { testID: 'Text-26', style: [s.statLabel, { color: colors.textSecondary }], componentId: 'stat-best-label' }, 'BEST STREAK')
          ),
          React.createElement(View, { testID: 'View-38', style: [s.statCard, { backgroundColor: colors.card }], componentId: 'stat-total' },
            React.createElement(MaterialIcons, { testID: 'MaterialIcons-16', name: 'check-circle-outline', size: 26, color: '#10B981' }),
            React.createElement(Text, { testID: 'Text-27', style: [s.statValue, { color: colors.textPrimary }], componentId: 'stat-total-value' }, totalDays.toString()),
            React.createElement(Text, { testID: 'Text-28', style: [s.statLabel, { color: colors.textSecondary }], componentId: 'stat-total-label' }, 'TOTAL DAYS')
          )
        ),

        React.createElement(View, { testID: 'View-39', style: [s.calCard, { backgroundColor: colors.card }], componentId: 'detail-calendar' },
          React.createElement(Text, { testID: 'Text-29', style: [s.calTitle, { color: colors.textPrimary }], componentId: 'cal-title' }, 'Last 30 Days'),
          React.createElement(View, { testID: 'View-40', style: { flexDirection: 'row', flexWrap: 'wrap' }, componentId: 'cal-dots' },
            last30.map(function (date) {
              const done = completions.some(function (c) { return c.habitId === habit.id && c.date === date; });
              const isToday = date === today;
              const dayNum = new Date(date + 'T00:00:00').getDate();

              return React.createElement(View, {
                testID: 'View-41', key: date,
                style: [s.calDot, { width: dotSize, height: dotSize, backgroundColor: done ? accentColor : isToday ? accentColor + '25' : colors.background, borderWidth: isToday ? 2 : 0, borderColor: accentColor }],
                componentId: 'cal-dot-' + date
              },
                React.createElement(Text, { testID: 'Text-30', style: { fontSize: 9, color: done ? '#fff' : isToday ? accentColor : colors.textSecondary, fontWeight: isToday ? '700' : '400' }, componentId: 'cal-day-' + date }, dayNum.toString())
              );
            })
          )
        )
      )
    );
  }
  // @end:DetailScreen

  // @section:ProgressScreen @depends:[ThemeContext,styles,store]
  function ProgressScreen() {
    const themeContext = useTheme();
    const colors = themeContext.colors;
    const insets = useSafeAreaInsets();
    const storeData = useStore();
    const habits = storeData.habits;
    const completions = storeData.completions;

    const last7 = getLast7();
    const dayInitials = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

    const overallStreak = habits.length === 0 ? 0 : Math.min.apply(null, habits.map(function (h) { return calcStreak(completions, h.id).current; }));

    return React.createElement(View, { testID: 'View-42', style: [s.screen, { backgroundColor: colors.background }], componentId: 'progress-screen' },
      React.createElement(ScrollView, {
        testID: 'ScrollView-3', contentContainerStyle: { paddingTop: insets.top + 16, paddingBottom: 100, paddingHorizontal: 20 },
        showsVerticalScrollIndicator: false,
        componentId: 'progress-scroll'
      },
        React.createElement(Text, { testID: 'Text-31', style: [s.screenTitle, { color: colors.textPrimary, marginBottom: 4 }], componentId: 'progress-title' }, 'Progress'),
        React.createElement(Text, { testID: 'Text-32', style: [s.cardDesc, { color: colors.textSecondary, marginBottom: 24 }], componentId: 'progress-subtitle' }, 'Your consistency at a glance'),

        React.createElement(View, { testID: 'View-43', style: [s.banner, { backgroundColor: PRIMARY }], componentId: 'progress-banner' },
          React.createElement(Text, { testID: 'Text-33', style: s.bannerLabel, componentId: 'banner-label' }, 'OVERALL MOMENTUM'),
          React.createElement(View, { testID: 'View-44', style: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: 16 }, componentId: 'banner-number-section' },
            React.createElement(Text, { testID: 'Text-34', style: s.bannerNumber, componentId: 'banner-number' }, overallStreak.toString()),
            React.createElement(Text, { testID: 'Text-35', style: s.bannerUnit, componentId: 'banner-unit' }, ' day streak')
          ),

          React.createElement(View, { testID: 'View-45', style: { flexDirection: 'row', justifyContent: 'space-between' }, componentId: 'banner-week-dots' },
            last7.map(function (date) {
              const d = new Date(date + 'T00:00:00');
              const allDone = habits.length > 0 && habits.every(function (h) { return completions.some(function (c) { return c.habitId === h.id && c.date === date; }); });
              const someDone = habits.some(function (h) { return completions.some(function (c) { return c.habitId === h.id && c.date === date; }); });

              return React.createElement(View, { testID: 'View-46', key: date, style: { alignItems: 'center' }, componentId: 'banner-week-item-' + date },
                React.createElement(View, { testID: 'View-47', style: [s.weekDot, { backgroundColor: allDone ? '#fff' : someDone ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.15)' }], componentId: 'week-dot-' + date },
                  allDone ? React.createElement(MaterialIcons, { testID: 'MaterialIcons-17', name: 'check', size: 16, color: PRIMARY }) : React.createElement(Text, { testID: 'Text-36', style: { fontSize: 12, color: '#fff', fontWeight: '600' }, componentId: 'week-date-' + date }, d.getDate().toString())
                ),
                React.createElement(Text, { testID: 'Text-37', style: s.weekDayLabel, componentId: 'week-label-' + date }, dayInitials[d.getDay()])
              );
            })
          )
        ),

        habits.length > 0 ? React.createElement(View, { testID: 'View-48', componentId: 'habit-streaks-section' },
          React.createElement(Text, { testID: 'Text-38', style: [s.sectionTitle, { color: colors.textPrimary }], componentId: 'habit-streaks-title' }, 'Habit Streaks'),
          habits.map(function (habit) {
            const streakData = calcStreak(completions, habit.id);
            const current = streakData.current;
            const longest = streakData.longest;
            const total = completions.filter(function (c) { return c.habitId === habit.id; }).length;
            const fillPct = longest > 0 ? Math.min(100, (current / longest) * 100) : 0;

            return React.createElement(View, { testID: 'View-49', key: habit.id, style: [s.progressHabitRow, { backgroundColor: colors.card }], componentId: 'progress-habit-' + habit.id },
              React.createElement(View, { testID: 'View-50', style: [s.iconBadge, { backgroundColor: (habit.color || PRIMARY) + '22', marginRight: 14 }], componentId: 'progress-habit-icon-' + habit.id },
                React.createElement(MaterialIcons, { testID: 'MaterialIcons-18', name: habit.icon || 'star', size: 22, color: habit.color || PRIMARY })
              ),
              React.createElement(View, { testID: 'View-51', style: { flex: 1 }, componentId: 'progress-habit-info-' + habit.id },
                React.createElement(Text, { testID: 'Text-39', style: [s.cardName, { color: colors.textPrimary, marginBottom: 6 }], componentId: 'progress-habit-name-' + habit.id }, habit.name),
                React.createElement(View, { testID: 'View-52', style: [s.progressTrack, { backgroundColor: colors.border, marginBottom: 4 }], componentId: 'progress-habit-track-' + habit.id },
                  React.createElement(View, { testID: 'View-53', style: [s.progressFill, { width: fillPct + '%', backgroundColor: habit.color || PRIMARY }], componentId: 'progress-habit-fill-' + habit.id })
                ),
                React.createElement(View, { testID: 'View-54', style: { flexDirection: 'row', gap: 12 }, componentId: 'progress-habit-stats-' + habit.id },
                  React.createElement(Text, { testID: 'Text-40', style: { fontSize: 12, color: '#F59E0B', fontWeight: '600' }, componentId: 'progress-habit-streak-' + habit.id }, '🔥 ' + current + ' day streak'),
                  React.createElement(Text, { testID: 'Text-41', style: { fontSize: 12, color: colors.textSecondary }, componentId: 'progress-habit-total-' + habit.id }, total + ' total')
                )
              ),
              React.createElement(View, { testID: 'View-55', style: { alignItems: 'center', marginLeft: 12 }, componentId: 'progress-habit-best-' + habit.id },
                React.createElement(Text, { testID: 'Text-42', style: [s.statValue, { color: habit.color || PRIMARY, fontSize: 20 }], componentId: 'progress-habit-best-value-' + habit.id }, longest.toString()),
                React.createElement(Text, { testID: 'Text-43', style: { fontSize: 10, color: colors.textSecondary }, componentId: 'progress-habit-best-label-' + habit.id }, 'best')
              )
            );
          })
        ) : React.createElement(View, { testID: 'View-56', style: { alignItems: 'center', paddingVertical: 48 }, componentId: 'progress-empty' },
          React.createElement(MaterialIcons, { testID: 'MaterialIcons-19', name: 'bar-chart', size: 52, color: colors.border }),
          React.createElement(Text, { testID: 'Text-44', style: [s.emptyTitle, { color: colors.textPrimary }], componentId: 'progress-empty-title' }, 'No data yet'),
          React.createElement(Text, { testID: 'Text-45', style: [s.emptySubtitle, { color: colors.textSecondary }], componentId: 'progress-empty-subtitle' }, 'Add habits and start completing them to see your progress')
        )
      )
    );
  }
  // @end:ProgressScreen

  // @section:SettingsScreen @depends:[ThemeContext,styles]
  function SettingsScreen() {
    const themeContext = useTheme();
    const colors = themeContext.colors;
    const darkMode = themeContext.darkMode;
    const toggle = themeContext.toggle;
    const insets = useSafeAreaInsets();

    return React.createElement(View, { testID: 'View-57', style: [s.screen, { backgroundColor: colors.background }], componentId: 'settings-screen' },
      React.createElement(ScrollView, {
        testID: 'ScrollView-4', contentContainerStyle: { paddingTop: insets.top + 16, paddingBottom: 100, paddingHorizontal: 20 },
        showsVerticalScrollIndicator: false,
        componentId: 'settings-scroll'
      },
        React.createElement(Text, { testID: 'Text-46', style: [s.screenTitle, { color: colors.textPrimary, marginBottom: 28 }], componentId: 'settings-title' }, 'Settings'),

        React.createElement(View, { testID: 'View-58', style: [s.card, { borderLeftWidth: 0, marginBottom: 24, padding: 20 }], componentId: 'settings-profile-card' },
          React.createElement(View, { testID: 'View-59', style: { flexDirection: 'row', alignItems: 'center' }, componentId: 'settings-profile-row' },
            React.createElement(View, { testID: 'View-60', style: [s.iconBadge, { backgroundColor: PRIMARY + '20', width: 56, height: 56, borderRadius: 28, marginRight: 16 }], componentId: 'settings-profile-icon' },
              React.createElement(MaterialIcons, { testID: 'MaterialIcons-20', name: 'person', size: 28, color: PRIMARY })
            ),
            React.createElement(View, { testID: 'View-61', componentId: 'settings-profile-text' },
              React.createElement(Text, { testID: 'Text-47', style: [s.cardName, { color: colors.textPrimary, fontSize: 17 }], componentId: 'settings-profile-name' }, 'Habit Builder'),
              React.createElement(Text, { testID: 'Text-48', style: [s.cardDesc, { color: colors.textSecondary }], componentId: 'settings-profile-desc' }, 'Building consistency daily')
            )
          )
        ),

        React.createElement(Text, { testID: 'Text-49', style: [s.sectionLabel, { color: colors.textSecondary }], componentId: 'settings-appearance-label' }, 'APPEARANCE'),
        React.createElement(View, { testID: 'View-62', style: [s.settingsGroup, { backgroundColor: colors.card }], componentId: 'settings-appearance-group' },
          React.createElement(View, { testID: 'View-63', style: [s.settingRow], componentId: 'settings-dark-mode-row' },
            React.createElement(View, { testID: 'View-64', style: { flexDirection: 'row', alignItems: 'center' }, componentId: 'settings-dark-mode-label-section' },
              React.createElement(View, { testID: 'View-65', style: [s.settingIconBox, { backgroundColor: '#37415118' }], componentId: 'settings-dark-mode-icon' },
                React.createElement(MaterialIcons, { testID: 'MaterialIcons-21', name: 'dark-mode', size: 19, color: '#374151' })
              ),
              React.createElement(Text, { testID: 'Text-50', style: [s.settingLabel, { color: colors.textPrimary }], componentId: 'settings-dark-mode-label' }, 'Dark Mode')
            ),
            React.createElement(Switch, { testID: 'Switch-1', value: darkMode, onValueChange: toggle, trackColor: { false: colors.border, true: PRIMARY }, thumbColor: '#fff', componentId: 'settings-dark-mode-switch' })
          )
        ),

        React.createElement(Text, { testID: 'Text-51', style: [s.sectionLabel, { color: colors.textSecondary }], componentId: 'settings-about-label' }, 'ABOUT'),
        React.createElement(View, { testID: 'View-66', style: [s.settingsGroup, { backgroundColor: colors.card }], componentId: 'settings-about-group' },
          React.createElement(View, { testID: 'View-67', style: [s.settingRow, { borderBottomWidth: 1, borderBottomColor: colors.border }], componentId: 'settings-version-row' },
            React.createElement(View, { testID: 'View-68', style: { flexDirection: 'row', alignItems: 'center' }, componentId: 'settings-version-label-section' },
              React.createElement(View, { testID: 'View-69', style: [s.settingIconBox, { backgroundColor: PRIMARY + '18' }], componentId: 'settings-version-icon' },
                React.createElement(MaterialIcons, { testID: 'MaterialIcons-22', name: 'info-outline', size: 19, color: PRIMARY })
              ),
              React.createElement(Text, { testID: 'Text-52', style: [s.settingLabel, { color: colors.textPrimary }], componentId: 'settings-version-label' }, 'Version')
            ),
            React.createElement(Text, { testID: 'Text-53', style: { color: colors.textSecondary, fontSize: 14 }, componentId: 'settings-version-value' }, '1.0.0')
          ),
          React.createElement(View, { testID: 'View-70', style: [s.settingRow], componentId: 'settings-love-row' },
            React.createElement(View, { testID: 'View-71', style: { flexDirection: 'row', alignItems: 'center' }, componentId: 'settings-love-label-section' },
              React.createElement(View, { testID: 'View-72', style: [s.settingIconBox, { backgroundColor: '#FEE2E2' }], componentId: 'settings-love-icon' },
                React.createElement(MaterialIcons, { testID: 'MaterialIcons-23', name: 'favorite-outline', size: 19, color: '#EF4444' })
              ),
              React.createElement(Text, { testID: 'Text-54', style: [s.settingLabel, { color: colors.textPrimary }], componentId: 'settings-love-label' }, 'Made with love')
            ),
            React.createElement(MaterialIcons, { testID: 'MaterialIcons-24', name: 'favorite', size: 18, color: '#EF4444', componentId: 'settings-love-icon-value' })
          )
        ),

        React.createElement(View, { testID: 'View-73', style: { alignItems: 'center', marginTop: 40 }, componentId: 'settings-footer' },
          React.createElement(View, { testID: 'View-74', style: [s.footerIcon, { backgroundColor: PRIMARY }], componentId: 'settings-footer-icon' },
            React.createElement(MaterialIcons, { testID: 'MaterialIcons-25', name: 'auto-awesome', size: 26, color: '#fff' })
          ),
          React.createElement(Text, { testID: 'Text-55', style: [s.cardName, { color: colors.textPrimary, marginBottom: 4 }], componentId: 'settings-footer-title' }, 'Habit Tracker'),
          React.createElement(Text, { testID: 'Text-56', style: [s.cardDesc, { color: colors.textSecondary, textAlign: 'center' }], componentId: 'settings-footer-desc' }, 'Build consistency, one day at a time')
        )
      )
    );
  }
  // @end:SettingsScreen

  // @section:TabNavigator @depends:[HomeScreen,ProgressScreen,SettingsScreen,ThemeContext,styles]
  function TabNavigator() {
    const themeContext = useTheme();
    const colors = themeContext.colors;
    const insets = useSafeAreaInsets();

    return React.createElement(Tab.Navigator, {
      testID: 'Navigator-1', screenOptions: {
        headerShown: false,
        tabBarStyle: {
          position: 'absolute',
          bottom: 0,
          height: 49 + insets.bottom,
          borderTopWidth: 0,
          backgroundColor: colors.card,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.08,
          shadowRadius: 12,
          elevation: 12,
        },
        tabBarActiveTintColor: PRIMARY,
        tabBarInactiveTintColor: colors.textSecondary,
      }
    },
      React.createElement(Tab.Screen, {
        testID: 'Screen-1', name: 'Home',
        component: HomeScreen,
        options: {
          tabBarLabel: 'Today',
          tabBarIcon: function (tabProps) {
            return React.createElement(MaterialIcons, { testID: 'MaterialIcons-26', name: 'today', size: 24, color: tabProps.color, componentId: 'tab-icon-home' });
          },
        },
        componentId: 'tab-home'
      }),
      React.createElement(Tab.Screen, {
        testID: 'Screen-2', name: 'Progress',
        component: ProgressScreen,
        options: {
          tabBarIcon: function (tabProps) {
            return React.createElement(MaterialIcons, { testID: 'MaterialIcons-27', name: 'bar-chart', size: 24, color: tabProps.color, componentId: 'tab-icon-progress' });
          },
        },
        componentId: 'tab-progress'
      }),
      React.createElement(Tab.Screen, {
        testID: 'Screen-3', name: 'Settings',
        component: SettingsScreen,
        options: {
          tabBarIcon: function (tabProps) {
            return React.createElement(MaterialIcons, { testID: 'MaterialIcons-28', name: 'settings', size: 24, color: tabProps.color, componentId: 'tab-icon-settings' });
          },
        },
        componentId: 'tab-settings'
      })
    );
  }
  // @end:TabNavigator

  // @section:RootStack @depends:[TabNavigator,DetailScreen]
  function RootStack() {
    return React.createElement(Stack.Navigator, { testID: 'Navigator-2', screenOptions: { headerShown: false }, componentId: 'root-stack' },
      React.createElement(Stack.Screen, { testID: 'Screen-4', name: 'Tabs', component: TabNavigator, componentId: 'stack-tabs' }),
      React.createElement(Stack.Screen, { testID: 'Screen-5', name: 'Detail', component: DetailScreen, componentId: 'stack-detail' })
    );
  }
  // @end:RootStack

  // @section:styles @depends:[]
  const s = StyleSheet.create({
    screen: { flex: 1 },

    screenTitle: { fontSize: 30, fontWeight: '800', letterSpacing: -0.4 },
    dateLabel: { fontSize: 13, fontWeight: '600', letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 4 },
    sectionTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 14, marginTop: 4 },
    sectionLabel: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10, marginTop: 16, marginLeft: 4 },
    label: { fontSize: 13, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 8 },

    card: {
      borderRadius: 18,
      marginBottom: 12,
      padding: 16,
      borderColor: 'rgba(15,118,110,0.12)',
      shadowColor: PRIMARY,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.08,
      shadowRadius: 14,
      elevation: 4,
      borderLeftWidth: 4,
      borderWidth: 1,
    },
    cardRow: { flexDirection: 'row', alignItems: 'center' },
    cardName: { fontSize: 16, fontWeight: '700', marginBottom: 2 },
    cardDesc: { fontSize: 13 },
    cardFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 },

    iconBadge: { width: 46, height: 46, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginRight: 14 },

    checkBtn: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', borderWidth: 2.5 },

    streakBadge: { flexDirection: 'row', alignItems: 'center' },
    streakText: { fontSize: 13, fontWeight: '600', marginLeft: 3 },
    dot: { width: 10, height: 10, borderRadius: 3, marginLeft: 3 },

    progressCard: {
      borderRadius: 20,
      padding: 20,
      marginBottom: 24,
      borderColor: 'rgba(15,118,110,0.12)',
      shadowColor: PRIMARY,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.08,
      shadowRadius: 16,
      elevation: 4,
      borderWidth: 1,
    },
    progressTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
    progressLabel: { fontSize: 15, fontWeight: '600' },
    progressCount: { fontSize: 26, fontWeight: 'bold', marginTop: 2 },
    progressIcon: { width: 52, height: 52, borderRadius: 26, justifyContent: 'center', alignItems: 'center' },
    progressTrack: { height: 8, borderRadius: 4, overflow: 'hidden', marginBottom: 0 },
    progressFill: { height: 8, borderRadius: 4 },
    allDoneText: { color: '#10B981', fontWeight: '700', marginTop: 10, fontSize: 14 },

    emptyState: { alignItems: 'center', paddingVertical: 60 },
    emptyIcon: { width: 100, height: 100, borderRadius: 50, justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
    emptyTitle: { fontSize: 22, fontWeight: 'bold', marginBottom: 8, textAlign: 'center' },
    emptySubtitle: { fontSize: 15, textAlign: 'center', lineHeight: 22, paddingHorizontal: 20 },

    fab: {
      position: 'absolute',
      right: 20,
      width: 58,
      height: 58,
      borderRadius: 29,
      justifyContent: 'center',
      alignItems: 'center',
      shadowColor: PRIMARY,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.28,
      shadowRadius: 12,
      elevation: 7,
    },

    modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(11,18,32,0.56)' },
    centered: { justifyContent: 'center', alignItems: 'center' },
    modalSheet: { borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 24, borderWidth: 1, borderColor: 'rgba(15,118,110,0.12)' },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    modalTitle: { fontSize: 22, fontWeight: 'bold' },

    input: { borderRadius: 12, padding: 14, fontSize: 16, marginBottom: 16, borderWidth: 1.5 },
    inputTall: { height: 80 },

    swatchRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 16 },
    swatch: { width: 36, height: 36, borderRadius: 18, margin: 4, justifyContent: 'center', alignItems: 'center' },
    iconRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 24 },
    iconBtn: { width: 44, height: 44, borderRadius: 12, margin: 4, justifyContent: 'center', alignItems: 'center', borderWidth: 1.5 },

    saveBtn: { borderRadius: 14, paddingVertical: 16, alignItems: 'center' },
    saveBtnText: { color: '#fff', fontSize: 17, fontWeight: 'bold' },

    deleteCard: { borderRadius: 20, padding: 28, marginHorizontal: 32, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(15,118,110,0.12)' },
    deleteIcon: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#FEF3C7', justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
    deleteTitle: { fontSize: 20, fontWeight: 'bold', textAlign: 'center', marginBottom: 10 },
    deleteBody: { fontSize: 15, textAlign: 'center', lineHeight: 22, marginBottom: 24 },
    deleteRow: { flexDirection: 'row', gap: 12, width: '100%' },
    deleteBtn: { flex: 1, borderRadius: 12, paddingVertical: 14, alignItems: 'center', borderWidth: 1.5 },

    detailHeader: { paddingHorizontal: 20, paddingBottom: 16, flexDirection: 'row', alignItems: 'center' },
    backBtn: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 12 },

    toggleBtn: { borderRadius: 20, padding: 22, marginBottom: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    toggleTitle: { fontSize: 16, fontWeight: '700', marginBottom: 4 },
    toggleCircle: { width: 50, height: 50, borderRadius: 25, justifyContent: 'center', alignItems: 'center' },

    statsRow: { flexDirection: 'row', gap: 12, marginBottom: 20 },
    statCard: { flex: 1, borderRadius: 16, padding: 16, alignItems: 'center' },
    statValue: { fontSize: 28, fontWeight: 'bold', marginTop: 6 },
    statLabel: { fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.6, marginTop: 2, textAlign: 'center' },

    calCard: { borderRadius: 20, padding: 20 },
    calTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 16 },
    calDot: { borderRadius: 8, margin: 3, justifyContent: 'center', alignItems: 'center' },

    banner: { borderRadius: 24, padding: 24, marginBottom: 24 },
    bannerLabel: { color: 'rgba(255,255,255,0.82)', fontSize: 13, fontWeight: '700', marginBottom: 4, letterSpacing: 0.6 },
    bannerNumber: { color: '#fff', fontSize: 48, fontWeight: 'bold', lineHeight: 52 },
    bannerUnit: { color: 'rgba(255,255,255,0.8)', fontSize: 18, marginBottom: 6 },
    weekDot: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginBottom: 6 },
    weekDayLabel: { fontSize: 11, color: 'rgba(255,255,255,0.7)', fontWeight: '600' },

    progressHabitRow: { borderRadius: 16, padding: 16, marginBottom: 12, flexDirection: 'row', alignItems: 'center' },

    settingsGroup: { borderRadius: 16, overflow: 'hidden', marginBottom: 4, borderWidth: 1, borderColor: 'rgba(15,118,110,0.12)' },
    settingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, paddingHorizontal: 18 },
    settingIconBox: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
    settingLabel: { fontSize: 16, fontWeight: '500' },
    footerIcon: { width: 54, height: 54, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  });
  // @end:styles

  return React.createElement(GestureHandlerRootView, { testID: 'GestureHandlerRootView-1', style: { flex: 1 } },
    React.createElement(SafeAreaProvider, { testID: 'SafeAreaProvider-1' },
      React.createElement(NavigationContainer, { testID: 'NavigationContainer-1' },
        React.createElement(ThemeProvider, { testID: 'ThemeProvider-1' }, React.createElement(RootStack, { testID: 'RootStack-1' }))
      )
    )
  );
};

module.exports = ComponentFunction;
module.exports.default = ComponentFunction;