import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/forum_provider.dart';
import '../providers/language_provider.dart';
import '../core/theme.dart';

class ForumScreen extends StatefulWidget {
  const ForumScreen({Key? key}) : super(key: key);

  @override
  State<ForumScreen> createState() => _ForumScreenState();
}

class _ForumScreenState extends State<ForumScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      Provider.of<ForumProvider>(context, listen: false).fetchPosts();
    });
  }

  final TextEditingController _titleController = TextEditingController();
  final TextEditingController _contentController = TextEditingController();

  @override
  void dispose() {
    _titleController.dispose();
    _contentController.dispose();
    super.dispose();
  }

  void _showCreatePostDialog(LanguageProvider lang, ForumProvider provider) {
    showDialog(
      context: context,
      builder: (context) {
        return AlertDialog(
          title: Text(lang.translate('New Forum Post', 'አዲስ የውይይት ርዕስ')),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(
                controller: _titleController,
                decoration: InputDecoration(
                  hintText: lang.translate('Title', 'ርዕስ'),
                ),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _contentController,
                decoration: InputDecoration(
                  hintText: lang.translate('What is on your mind?', 'ምን እያሰቡ ነው?'),
                ),
                maxLines: 4,
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: Text(lang.translate('Cancel', 'ሰርዝ')),
            ),
            ElevatedButton(
              onPressed: () async {
                final title = _titleController.text.trim();
                final content = _contentController.text.trim();
                if (title.isNotEmpty && content.isNotEmpty) {
                  final success = await provider.createPost(title, content);
                  if (success) {
                    _titleController.clear();
                    _contentController.clear();
                    if (mounted) Navigator.pop(context);
                  }
                }
              },
              child: Text(lang.translate('Post', 'ለጥፍ')),
            ),
          ],
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final lang = Provider.of<LanguageProvider>(context);

    return Scaffold(
      floatingActionButton: Consumer<ForumProvider>(
        builder: (context, provider, child) {
          return FloatingActionButton(
            backgroundColor: AppTheme.primaryColor,
            child: const Icon(Icons.add, color: Colors.white),
            onPressed: () => _showCreatePostDialog(lang, provider),
          );
        }
      ),
      body: Consumer<ForumProvider>(
        builder: (context, provider, child) {
          return Column(
            children: [
              Padding(
                padding: const EdgeInsets.all(16.0),
                child: TextField(
                  decoration: InputDecoration(
                    hintText: lang.translate('Search Forum...', 'መድረኩን ፈልግ...'),
                    prefixIcon: const Icon(Icons.search),
                    contentPadding: const EdgeInsets.symmetric(vertical: 0),
                  ),
                ),
              ),
              Expanded(
                child: provider.isLoading && provider.posts.isEmpty
                    ? const Center(child: CircularProgressIndicator())
                    : provider.posts.isEmpty
                        ? Center(child: Text(lang.translate('No forum posts available.', 'ምንም የመድረክ ውይይት የለም።')))
                        : ListView.builder(
                            padding: const EdgeInsets.all(16.0),
                            itemCount: provider.posts.length,
                            itemBuilder: (context, index) {
                              final post = provider.posts[index];
                              return _buildPostCard(context, post, lang);
                            },
                          ),
              ),
            ],
          );
        },
      ),
    );
  }

  Widget _buildPostCard(BuildContext context, ForumPost post, LanguageProvider lang) {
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
            Row(
              children: [
                CircleAvatar(
                  backgroundColor: AppTheme.primaryColor.withOpacity(0.1),
                  child: Text(
                    post.authorName[0].toUpperCase(),
                    style: const TextStyle(color: AppTheme.primaryColor, fontWeight: FontWeight.bold),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        post.authorName,
                        style: const TextStyle(fontWeight: FontWeight.w600),
                      ),
                      Text(
                        post.createdAt,
                        style: TextStyle(color: Colors.grey.shade500, fontSize: 12),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Text(
              post.title,
              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
            ),
            const SizedBox(height: 8),
            Text(
              post.content,
              style: TextStyle(color: Colors.grey.shade700, height: 1.4),
              maxLines: 3,
              overflow: TextOverflow.ellipsis,
            ),
            const SizedBox(height: 16),
            Divider(color: Colors.grey.shade200),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceAround,
              children: [
                _buildInteractionButton(Icons.thumb_up_outlined, '${post.likesCount} ${lang.translate("Likes", "ውዴታዎች")}'),
                _buildInteractionButton(Icons.comment_outlined, '${post.commentsCount} ${lang.translate("Comments", "አስተያየቶች")}'),
                _buildInteractionButton(Icons.share_outlined, lang.translate("Share", "አጋራ")),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildInteractionButton(IconData icon, String label) {
    return TextButton.icon(
      onPressed: () {},
      icon: Icon(icon, size: 20, color: Colors.grey.shade600),
      label: Text(
        label,
        style: TextStyle(color: Colors.grey.shade600, fontSize: 13),
      ),
      style: TextButton.styleFrom(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      ),
    );
  }
}
