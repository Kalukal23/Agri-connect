import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../core/theme.dart';
import '../providers/auth_provider.dart';
import '../providers/language_provider.dart';

import 'dashboard_screen.dart';
import 'market_screen.dart';
import 'weather_screen.dart';
import 'advice_screen.dart';
import 'questions_screen.dart';
import 'forum_screen.dart';

class MainDashboard extends StatefulWidget {
  const MainDashboard({Key? key}) : super(key: key);

  @override
  State<MainDashboard> createState() => _MainDashboardState();
}

class _MainDashboardState extends State<MainDashboard> {
  int _currentIndex = 0;

  final List<Widget> _screens = [
    const DashboardScreen(),
    const MarketScreen(),
    const WeatherScreen(),
    const AdviceScreen(),
    const QuestionsScreen(),
    const ForumScreen(),
  ];

  void _onMenuSelected(int index) {
    setState(() {
      _currentIndex = index;
    });
    Navigator.pop(context); // Close the drawer
  }

  @override
  Widget build(BuildContext context) {
    final authProvider = Provider.of<AuthProvider>(context);
    final user = authProvider.currentUser;
    final lang = Provider.of<LanguageProvider>(context);

    // List of localized menu titles
    final List<Map<String, dynamic>> menuItems = [
      {
        'title': lang.translate('Dashboard', 'ዳሽቦርድ'),
        'icon': Icons.dashboard,
      },
      {
        'title': lang.translate('Market Prices', 'የገበያ ዋጋዎች'),
        'icon': Icons.attach_money,
      },
      {
        'title': lang.translate('Weather', 'የአየር ሁኔታ'),
        'icon': Icons.cloud_outlined,
      },
      {
        'title': lang.translate('Advice', 'ምክር'),
        'icon': Icons.description_outlined,
      },
      {
        'title': lang.translate('Questions', 'ጥያቄዎች'),
        'icon': Icons.help_outline,
      },
      {
        'title': lang.translate('Forum', 'መድረክ'),
        'icon': Icons.forum_outlined,
      },
    ];

    return Scaffold(
      appBar: AppBar(
        title: Text(menuItems[_currentIndex]['title']),
        actions: [
          IconButton(
            icon: Icon(lang.isAmharic ? Icons.language : Icons.g_translate),
            tooltip: 'Toggle Language',
            onPressed: () {
              lang.toggleLanguage();
            },
          ),
          IconButton(
            icon: const Icon(Icons.notifications_outlined),
            onPressed: () {},
          )
        ],
      ),
      drawer: Drawer(
        child: Column(
          children: [
            UserAccountsDrawerHeader(
              decoration: const BoxDecoration(
                color: AppTheme.primaryColor,
              ),
              accountName: Text(user?.name ?? 'Farmer'),
              accountEmail: Text(user?.email ?? ''),
              currentAccountPicture: CircleAvatar(
                backgroundColor: Colors.white,
                child: Text(
                  (user?.name.isNotEmpty == true) ? user!.name[0].toUpperCase() : 'F',
                  style: const TextStyle(fontSize: 24, color: AppTheme.primaryColor),
                ),
              ),
            ),
            Expanded(
              child: ListView.builder(
                padding: EdgeInsets.zero,
                itemCount: menuItems.length,
                itemBuilder: (context, index) {
                  return ListTile(
                    leading: Icon(
                      menuItems[index]['icon'],
                      color: _currentIndex == index ? AppTheme.primaryColor : Colors.grey.shade600,
                    ),
                    title: Text(
                      menuItems[index]['title'],
                      style: TextStyle(
                        fontWeight: _currentIndex == index ? FontWeight.bold : FontWeight.normal,
                        color: _currentIndex == index ? AppTheme.primaryColor : Colors.black87,
                      ),
                    ),
                    selected: _currentIndex == index,
                    selectedTileColor: AppTheme.primaryColor.withOpacity(0.1),
                    onTap: () => _onMenuSelected(index),
                  );
                },
              ),
            ),
            const Divider(),
            ListTile(
              leading: const Icon(Icons.logout, color: AppTheme.errorColor),
              title: Text(
                lang.translate('Logout', 'ውጣ'),
                style: const TextStyle(color: AppTheme.errorColor),
              ),
              onTap: () {
                authProvider.logout();
              },
            ),
            const SizedBox(height: 16),
          ],
        ),
      ),
      body: _screens[_currentIndex],
    );
  }
}
