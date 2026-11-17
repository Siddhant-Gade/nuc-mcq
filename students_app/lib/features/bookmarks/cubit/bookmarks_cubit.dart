import 'package:flutter_bloc/flutter_bloc.dart';
import '../repository/bookmarks_repository.dart';

class BookmarksState {
  const BookmarksState({
    required this.bookmarkedIds,
    this.isLoading = false,
  });

  final Set<String> bookmarkedIds;
  final bool isLoading;

  bool isBookmarked(String id) => bookmarkedIds.contains(id);
  bool isMaterialBookmarked(String materialId) =>
      bookmarkedIds.contains('mat_$materialId') || bookmarkedIds.contains(materialId);
  bool isQuestionBookmarked(String questionId) =>
      bookmarkedIds.contains(questionId) && !questionId.startsWith('mat_');

  int get count => bookmarkedIds.length;
  int get questionCount => bookmarkedIds.where((id) => !id.startsWith('mat_')).length;
  int get materialCount => bookmarkedIds.where((id) => id.startsWith('mat_')).length;

  BookmarksState copyWith({
    Set<String>? bookmarkedIds,
    bool? isLoading,
  }) {
    return BookmarksState(
      bookmarkedIds: bookmarkedIds ?? this.bookmarkedIds,
      isLoading: isLoading ?? this.isLoading,
    );
  }
}

class BookmarksCubit extends Cubit<BookmarksState> {
  BookmarksCubit(this._repository)
      : super(const BookmarksState(bookmarkedIds: {}, isLoading: true)) {
    loadBookmarks();
  }

  final BookmarksRepository _repository;

  Future<void> loadBookmarks() async {
    try {
      final ids = await _repository.getBookmarkedIds();
      if (!isClosed) emit(state.copyWith(bookmarkedIds: ids, isLoading: false));
    } catch (_) {
      if (!isClosed) emit(state.copyWith(isLoading: false));
    }
  }

  Future<bool> toggleBookmark(String id) async {
    try {
      final isNowBookmarked = await _repository.toggleBookmark(id);
      final updated = Set<String>.from(state.bookmarkedIds);
      if (isNowBookmarked) {
        updated.add(id);
      } else {
        updated.remove(id);
      }
      if (!isClosed) emit(state.copyWith(bookmarkedIds: updated, isLoading: false));
      return isNowBookmarked;
    } catch (_) {
      if (!isClosed) emit(state.copyWith(isLoading: false));
      return state.isBookmarked(id);
    }
  }

  /// Clears bookmarks (device-shared storage) on explicit sign-out.
  Future<void> clearAll() async {
    try {
      await _repository.clearAll();
    } catch (_) {}
    if (!isClosed) emit(state.copyWith(bookmarkedIds: {}, isLoading: false));
  }

  Future<bool> toggleMaterialBookmark(String materialId) async {
    final key = 'mat_$materialId';
    return toggleBookmark(key);
  }
}
