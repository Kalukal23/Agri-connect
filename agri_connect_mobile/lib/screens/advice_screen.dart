import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/advice_provider.dart';
import '../providers/language_provider.dart';
import '../core/theme.dart';

class AdviceScreen extends StatefulWidget {
  const AdviceScreen({Key? key}) : super(key: key);

  @override
  State<AdviceScreen> createState() => _AdviceScreenState();
}

class _AdviceScreenState extends State<AdviceScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      Provider.of<AdviceProvider>(context, listen: false).fetchAdvice();
    });
  }

  @override
  Widget build(BuildContext context) {
    final lang = Provider.of<LanguageProvider>(context);
    final title = lang.translate('Agricultural Advice', 'የእርሻ ምክር');

    return Scaffold(
      appBar: AppBar(
        title: Text(title),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () {
              Provider.of<AdviceProvider>(context, listen: false).fetchAdvice();
            },
          )
        ],
      ),
      body: Consumer<AdviceProvider>(
        builder: (context, provider, child) {
          if (provider.isLoading && provider.adviceList.isEmpty) {
            return const Center(child: CircularProgressIndicator());
          }

          if (provider.adviceList.isEmpty) {
            return Center(child: Text(lang.translate('No advice available.', 'ምንም ምክር የለም።')));
          }

          return ListView.builder(
            padding: const EdgeInsets.all(16.0),
            itemCount: provider.adviceList.length,
            itemBuilder: (context, index) {
              final advice = provider.adviceList[index];
              return _buildAdviceCard(context, advice);
            },
          );
        },
      ),
    );
  }

  Widget _buildAdviceCard(BuildContext context, AdviceModel advice) {
    return Card(
      elevation: 0,
      margin: const EdgeInsets.only(bottom: 16),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: BorderSide(color: Colors.grey.shade200),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
              decoration: BoxDecoration(
                color: AppTheme.primaryColor.withOpacity(0.1),
                borderRadius: BorderRadius.circular(20),
              ),
              child: Text(
                advice.category,
                style: const TextStyle(color: AppTheme.primaryColor, fontWeight: FontWeight.bold, fontSize: 12),
              ),
            ),
            const SizedBox(height: 12),
            Text(
              advice.title,
              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 18),
            ),
            const SizedBox(height: 8),
            Text(
              advice.content,
              style: TextStyle(color: Colors.grey.shade600, height: 1.5),
              maxLines: 3,
              overflow: TextOverflow.ellipsis,
            ),
            const SizedBox(height: 16),
            Text(
              advice.createdAt,
              style: TextStyle(color: Colors.grey.shade400, fontSize: 12),
            ),
          ],
        ),
      ),
    );
  }
}
