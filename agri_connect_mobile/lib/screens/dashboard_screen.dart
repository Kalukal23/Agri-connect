import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../providers/advice_provider.dart';
import '../providers/market_provider.dart';
import '../providers/language_provider.dart';
import '../core/theme.dart';

class DashboardScreen extends StatefulWidget {
  const DashboardScreen({Key? key}) : super(key: key);

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      Provider.of<AdviceProvider>(context, listen: false).fetchAdvice();
      Provider.of<MarketProvider>(context, listen: false).fetchPrices();
    });
  }

  @override
  Widget build(BuildContext context) {
    final lang = Provider.of<LanguageProvider>(context);

    return Scaffold(
      body: RefreshIndicator(
        onRefresh: () async {
          await Provider.of<AdviceProvider>(context, listen: false).fetchAdvice();
          await Provider.of<MarketProvider>(context, listen: false).fetchPrices();
        },
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(16.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              _buildSectionHeader(
                title: lang.translate('Farming Advice', 'የእርሻ ምክር'),
                icon: Icons.auto_awesome_mosaic,
                actionText: lang.translate('View All', 'ሁሉንም እይ'),
                onActionPressed: () {
                  // Handled by main navigation ideally, but simple placeholder for now
                },
              ),
              const SizedBox(height: 16),
              _buildAdviceHorizontalList(lang),
              const SizedBox(height: 32),
              _buildSectionHeader(
                title: lang.translate('Market Prices', 'የገበያ ዋጋዎች'),
                icon: Icons.query_stats,
                actionText: lang.translate('View All', 'ሁሉንም እይ'),
                onActionPressed: () {},
              ),
              const SizedBox(height: 16),
              _buildMarketList(lang),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildSectionHeader({
    required String title,
    required IconData icon,
    required String actionText,
    required VoidCallback onActionPressed,
  }) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Row(
          children: [
            Icon(icon, color: AppTheme.primaryColor),
            const SizedBox(width: 8),
            Text(
              title,
              style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
            ),
          ],
        ),
        TextButton(
          onPressed: onActionPressed,
          child: Row(
            children: [
              Text(actionText, style: const TextStyle(color: AppTheme.primaryColor)),
              const SizedBox(width: 4),
              const Icon(Icons.arrow_forward, size: 16, color: AppTheme.primaryColor),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildAdviceHorizontalList(LanguageProvider lang) {
    return Consumer<AdviceProvider>(
      builder: (context, provider, child) {
        if (provider.isLoading && provider.adviceList.isEmpty) {
          return const SizedBox(
            height: 160,
            child: Center(child: CircularProgressIndicator()),
          );
        }

        if (provider.adviceList.isEmpty) {
          return SizedBox(
            height: 160,
            child: Center(child: Text(lang.translate('No advice available.', 'ምንም ምክር የለም።'))),
          );
        }

        return SizedBox(
          height: 160,
          child: ListView.builder(
            scrollDirection: Axis.horizontal,
            itemCount: provider.adviceList.length > 5 ? 5 : provider.adviceList.length, // Show recent 5
            itemBuilder: (context, index) {
              final advice = provider.adviceList[index];
              return Container(
                width: 280,
                margin: const EdgeInsets.only(right: 16),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: Colors.grey.shade200),
                ),
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(
                        color: AppTheme.primaryColor.withOpacity(0.1),
                        borderRadius: BorderRadius.circular(20),
                      ),
                      child: Text(
                        advice.category,
                        style: const TextStyle(color: AppTheme.primaryColor, fontSize: 12, fontWeight: FontWeight.bold),
                      ),
                    ),
                    const SizedBox(height: 12),
                    Text(
                      advice.title,
                      style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    const SizedBox(height: 8),
                    Text(
                      advice.content,
                      style: TextStyle(color: Colors.grey.shade600, fontSize: 13),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                    const Spacer(),
                    Text(
                      advice.createdAt,
                      style: TextStyle(color: Colors.grey.shade400, fontSize: 12),
                    ),
                  ],
                ),
              );
            },
          ),
        );
      },
    );
  }

  Widget _buildMarketList(LanguageProvider lang) {
    return Consumer<MarketProvider>(
      builder: (context, provider, child) {
        if (provider.isLoading && provider.prices.isEmpty) {
          return const Center(child: CircularProgressIndicator());
        }

        if (provider.prices.isEmpty) {
          return Center(child: Text(lang.translate('No market data available.', 'ምንም የገበያ መረጃ የለም።')));
        }

        return Container(
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: Colors.grey.shade200),
          ),
          child: Column(
            children: [
              // Header Row
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                child: Row(
                  children: [
                    Expanded(flex: 2, child: Text(lang.translate('Crop', 'ሰብል'), style: const TextStyle(fontWeight: FontWeight.bold))),
                    Expanded(flex: 2, child: Text(lang.translate('Market', 'ገበያ'), style: const TextStyle(fontWeight: FontWeight.bold))),
                    Expanded(flex: 2, child: Text(lang.translate('Price', 'ዋጋ'), style: const TextStyle(fontWeight: FontWeight.bold))),
                    Expanded(flex: 2, child: Text(lang.translate('Updated', 'የተሻሻለበት'), style: const TextStyle(fontWeight: FontWeight.bold))),
                  ],
                ),
              ),
              const Divider(height: 1),
              // List Items (take first 6 recent prices for dashboard)
              ...provider.prices.take(6).map((price) {
                return Column(
                  children: [
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
                      child: Row(
                        children: [
                          Expanded(flex: 2, child: Text(price.cropName, style: const TextStyle(fontWeight: FontWeight.w500))),
                          Expanded(flex: 2, child: Text(price.marketName, style: TextStyle(color: Colors.grey.shade600))),
                          Expanded(
                            flex: 2,
                            child: Text(
                              'ETB ${price.currentPrice.toStringAsFixed(2)} / ${price.unit}',
                              style: const TextStyle(color: AppTheme.primaryColor, fontWeight: FontWeight.bold),
                            ),
                          ),
                          Expanded(flex: 2, child: Text('Today', style: TextStyle(color: Colors.grey.shade500))), // Should ideally map to actual date
                        ],
                      ),
                    ),
                    const Divider(height: 1),
                  ],
                );
              }).toList(),
            ],
          ),
        );
      },
    );
  }
}
