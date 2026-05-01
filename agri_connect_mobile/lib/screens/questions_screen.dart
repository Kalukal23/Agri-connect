import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/questions_provider.dart';
import '../providers/language_provider.dart';
import '../core/theme.dart';

class QuestionsScreen extends StatefulWidget {
  const QuestionsScreen({Key? key}) : super(key: key);

  @override
  State<QuestionsScreen> createState() => _QuestionsScreenState();
}

class _QuestionsScreenState extends State<QuestionsScreen> {
  final TextEditingController _questionController = TextEditingController();

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      Provider.of<QuestionsProvider>(context, listen: false).fetchQuestions();
    });
  }

  @override
  void dispose() {
    _questionController.dispose();
    super.dispose();
  }

  void _showAskQuestionDialog(LanguageProvider lang, QuestionsProvider provider) {
    showDialog(
      context: context,
      builder: (context) {
        return AlertDialog(
          title: Text(lang.translate('Ask a Question', 'ጥያቄ ይጠይቁ')),
          content: TextField(
            controller: _questionController,
            decoration: InputDecoration(
              hintText: lang.translate('Type your question here...', 'ጥያቄዎን እዚህ ይጻፉ...'),
            ),
            maxLines: 3,
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: Text(lang.translate('Cancel', 'ሰርዝ')),
            ),
            ElevatedButton(
              onPressed: () async {
                final text = _questionController.text.trim();
                if (text.isNotEmpty) {
                  final success = await provider.askQuestion(text);
                  if (success) {
                    _questionController.clear();
                    if (context.mounted) {
                      Navigator.pop(context);
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(content: Text(lang.translate('Question submitted successfully!', 'ጥያቄዎ በትክክል ገብቷል!'))),
                      );
                    }
                  } else {
                    if (context.mounted) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(
                          content: Text(provider.errorMessage ?? lang.translate('Failed to submit question.', 'ጥያቄውን ማስገባት አልተቻለም።')),
                          backgroundColor: Colors.red,
                        ),
                      );
                    }
                  }
                }
              },
              child: Text(lang.translate('Submit', 'አስገባ')),
            ),
          ],
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final lang = Provider.of<LanguageProvider>(context);
    final title = lang.translate('My Questions', 'ጥያቄዎች');

    return Scaffold(
      appBar: AppBar(
        title: Text(title),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () {
              Provider.of<QuestionsProvider>(context, listen: false).fetchQuestions();
            },
          )
        ],
      ),
      floatingActionButton: Consumer<QuestionsProvider>(
        builder: (context, provider, child) {
          return FloatingActionButton.extended(
            backgroundColor: AppTheme.primaryColor,
            onPressed: () => _showAskQuestionDialog(lang, provider),
            icon: const Icon(Icons.add, color: Colors.white),
            label: Text(lang.translate('Ask', 'ጠይቅ'), style: const TextStyle(color: Colors.white)),
          );
        }
      ),
      body: Consumer<QuestionsProvider>(
        builder: (context, provider, child) {
          return Column(
            children: [
              // Search and Filter UI matching web dashboard
              Padding(
                padding: const EdgeInsets.all(16.0),
                child: Row(
                  children: [
                    Expanded(
                      child: TextField(
                        decoration: InputDecoration(
                          hintText: lang.translate('Search Questions', 'ጥያቄዎችን ፈልግ'),
                          prefixIcon: const Icon(Icons.search),
                          contentPadding: const EdgeInsets.symmetric(vertical: 0),
                        ),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                      decoration: BoxDecoration(
                        border: Border.all(color: Colors.grey.shade300),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: DropdownButton<String>(
                        value: 'All Statuses',
                        underline: const SizedBox(),
                        items: const [
                          DropdownMenuItem(value: 'All Statuses', child: Text('All')),
                        ],
                        onChanged: (val) {},
                      ),
                    ),
                  ],
                ),
              ),
              Expanded(
                child: provider.isLoading && provider.questions.isEmpty
                    ? const Center(child: CircularProgressIndicator())
                    : provider.questions.isEmpty
                        ? Center(child: Text(lang.translate('No questions asked yet.', 'እስካሁን ምንም ጥያቄ አልጠየቁም።')))
                        : ListView.builder(
                            padding: const EdgeInsets.all(16.0),
                            itemCount: provider.questions.length,
                            itemBuilder: (context, index) {
                              final question = provider.questions[index];
                              return _buildQuestionCard(context, question, lang);
                            },
                          ),
              ),
            ],
          );
        },
      ),
    );
  }

  Widget _buildQuestionCard(BuildContext context, QuestionModel question, LanguageProvider lang) {
    return Card(
      elevation: 0,
      margin: const EdgeInsets.only(bottom: 12),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: BorderSide(color: Colors.grey.shade200),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(Icons.help_outline, color: AppTheme.primaryColor),
                const SizedBox(width: 8),
                Text(
                  question.category,
                  style: const TextStyle(color: AppTheme.primaryColor, fontWeight: FontWeight.bold),
                ),
                const Spacer(),
                Text(
                  question.createdAt,
                  style: TextStyle(color: Colors.grey.shade500, fontSize: 12),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Text(
              question.question,
              style: const TextStyle(fontSize: 16, height: 1.4),
            ),
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
              decoration: BoxDecoration(
                color: Colors.grey.shade100,
                borderRadius: BorderRadius.circular(20),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(Icons.comment, size: 16, color: Colors.grey),
                  const SizedBox(width: 6),
                  Text(
                    '${question.answerCount} ${lang.translate("Answers", "መልሶች")}',
                    style: TextStyle(color: Colors.grey.shade700, fontSize: 12, fontWeight: FontWeight.bold),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
