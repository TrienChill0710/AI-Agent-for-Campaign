'use client';

import ArtworkEmptyState from '@/components/artwork/listing/ArtworkEmptyState';
import ArtworkGrid from '@/components/artwork/listing/ArtworkGrid';
import ArtworkGridSkeleton from '@/components/artwork/listing/ArtworkGridSkeleton';
import ImportCanvaDialog from '@/components/artwork/listing/ImportCanvaDialog';
import ImportPsdDialog from '@/components/artwork/listing/ImportPsdDialog';
import SetupArtworkDialog from '@/components/artwork/listing/SetupArtworkDialog';
import ArtworkToolbar, {
  ARTWORK_FILTER_OPTIONS,
} from '@/components/artwork/listing/ArtworkToolbar';
import CreateActionCard from '@/components/artwork/listing/CreateActionCard';
import CreateFolderModal from '@/components/artwork/listing/CreateFolderModal';
import FolderViewHeader from '@/components/artwork/listing/FolderViewHeader';
import AssetSelectionFooter from '@/components/assets/AssetSelectionFooter';
import SegmentedTab from '@/components/system/SegmentedTab/SegmentedTab';
import { SETUP_OPTIONS } from '@/constants/artwork.constants';
import { useArtworkViewState } from '@/hooks/artwork/listing/useArtworkViewState';

interface ArtworkViewProps {
  folderId?: string;
}

export default function ArtworkView({ folderId }: ArtworkViewProps = {}) {
  const {
    view,
    collection,
    filters,
    selection,
    rename,
    refs,
    importPsd,
    importCanva,
    bulkSelection,
    bulkMoveOnMove,
    bulkMoveTargets,
    handleDuplicateSelected,
    handleDeleteSelected,
    handleAddLibraryFromBulkMove,
  } = useArtworkViewState({
    folderId,
  });

  return (
    <div className='relative h-full'>
      <div
        ref={refs.scrollContainerRef}
        data-frosted-scroll
        className='h-full overflow-y-auto bg-(--background-common-surface)'
      >
        <div className='min-h-full pb-6'>
          {collection.currentFolder ? (
            <FolderViewHeader
              searchText={filters.searchText}
              sortBy={filters.sortBy}
              filterBy={filters.filterBy}
              folderTitle={collection.getItemTitle(collection.currentFolder)}
              onSearchChange={filters.setSearchText}
              onSearchSubmit={filters.setSubmittedSearchText}
              onSearchClear={filters.clearSearch}
              onSortChange={filters.setSortBy}
              onFilterChange={filters.setFilterBy}
            />
          ) : (
            <>
              <section className='flex flex-col items-center gap-8 px-6 pt-4 pb-16'>
                <h1 className='m-0 w-150 text-center t30-semibold tracking-(--tracking-display-tight) text-(--content-neutral-strong)'>
                  What do you want to create today?
                </h1>
                <SegmentedTab
                  className='w-97.5'
                  fullWidth
                  items={[
                    { id: 'projects', label: 'Your projects' },
                    { id: 'template', label: 'Template' },
                  ]}
                  selectedKey={view.activeTab}
                  onSelectionChange={view.setActiveTab}
                />
                <div
                  className='grid grid-cols-[repeat(3,minmax(0,339px))] gap-6 max-[1120px]:w-[min(100%,339px)] max-[1120px]:grid-cols-1' // design-allow-arbitrary
                >
                  <CreateActionCard kind='project' onPress={view.openCreateArtwork} />
                  <CreateActionCard kind='psd' onPress={view.handleOpenImportPsd} />
                  <CreateActionCard kind='canva' onPress={view.handleOpenImportCanva} />
                </div>
              </section>

              <section className='flex flex-col'>
                <div className='flex flex-col gap-4 px-6 pb-3'>
                  <h2 className='m-0 t20-semibold tracking-(--tracking-display-tight) text-(--content-neutral-strong)'>
                    Recent
                  </h2>
                  <ArtworkToolbar
                    searchText={filters.searchText}
                    sortBy={filters.sortBy}
                    filterBy={filters.filterBy}
                    filterOptions={ARTWORK_FILTER_OPTIONS}
                    onSearchChange={filters.setSearchText}
                    onSearchSubmit={filters.setSubmittedSearchText}
                    onSearchClear={filters.clearSearch}
                    onSortChange={filters.setSortBy}
                    onFilterChange={filters.setFilterBy}
                  />
                </div>
              </section>
            </>
          )}

          <div className='px-3'>
            {collection.isLoading && collection.visibleItems.length === 0 ? (
              <ArtworkGridSkeleton />
            ) : collection.isError && collection.visibleItems.length === 0 ? (
              <div className='flex items-center justify-center px-6 py-16 text-center t14-regular text-(--content-neutral-medium)'>
                Failed to load artworks.
              </div>
            ) : collection.isSearchEmpty || collection.isFolderEmpty || collection.isRootEmpty ? (
              <ArtworkEmptyState
                variant={
                  collection.isSearchEmpty ? 'search' : collection.isFolderEmpty ? 'folder' : 'root'
                }
              />
            ) : (
              <>
                <ArtworkGrid
                  items={collection.visibleItems}
                  collection={{
                    currentFolderExists: Boolean(collection.currentFolder),
                    moveFolderOptions: collection.moveFolderOptions,
                    projectCountsByFolderId: collection.projectCountsByFolderId,
                    getItemTitle: collection.getItemTitle,
                  }}
                  selection={selection}
                  rename={rename}
                  scrollContainerRef={refs.scrollContainerRef}
                />
                <div ref={refs.loadMoreRef} className='h-px w-full' aria-hidden='true' />
                {collection.hasNextPage && collection.isFetchingNextPage && (
                  <div
                    className='flex items-center justify-center px-0 pb-6 pt-2'
                    role='status'
                    aria-label='Loading more artworks'
                  >
                    <div className='h-6 w-6 animate-spin rounded-full border-3 border-(--content-primary-default) border-t-transparent' />
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        <SetupArtworkDialog
          isOpen={view.createArtwork.isOpen}
          setupOptions={SETUP_OPTIONS}
          selectedOptionId={view.createArtwork.selectedOptionId}
          widthValue={view.createArtwork.widthInput}
          heightValue={view.createArtwork.heightInput}
          resolution={view.createArtwork.resolutionInput}
          unit={view.createArtwork.unit}
          isAspectRatioLocked={view.createArtwork.isAspectRatioLocked}
          dimensionError={view.createArtwork.dimensionError}
          resolutionError={view.createArtwork.resolutionError}
          isSubmitting={view.createArtwork.isCreating}
          isSubmitDisabled={!view.createArtwork.canSubmit}
          onOpenChange={view.createArtwork.setIsOpen}
          onOptionChange={view.createArtwork.selectOption}
          onWidthChange={view.createArtwork.setWidthValue}
          onHeightChange={view.createArtwork.setHeightValue}
          onResolutionChange={view.createArtwork.setResolutionValue}
          onUnitChange={view.createArtwork.setUnitValue}
          onAspectRatioLockedChange={view.createArtwork.setAspectRatioLockedValue}
          onSubmit={view.createArtwork.handleSubmit}
        />

        <ImportPsdDialog
          isOpen={view.isImportPsdOpen}
          hiddenInputRef={refs.hiddenInputRef}
          isDragging={importPsd.isDragging}
          isUploading={importPsd.isUploading}
          isImporting={importPsd.isImporting}
          selectedFileName={importPsd.selectedFileName}
          parsedPsd={importPsd.parsedPsd}
          searchText={importPsd.searchText}
          filteredLayers={importPsd.filteredLayers}
          selectedLayerIds={importPsd.selectedLayerIds}
          layerTargetTypes={importPsd.layerTargetTypes}
          selectedLayerCount={importPsd.selectedLayerCount}
          hasUnresolvedTargetType={importPsd.hasUnresolvedTargetType}
          areAllVisibleLayersSelected={importPsd.areAllVisibleLayersSelected}
          isSomeVisibleLayerSelected={importPsd.isSomeVisibleLayerSelected}
          onOpenChange={view.handleImportPsdOpenChange}
          onBrowse={importPsd.handleBrowse}
          onFileChange={importPsd.handleFileChange}
          onDragOver={importPsd.handleDragOver}
          onDragLeave={importPsd.handleDragLeave}
          onDrop={importPsd.handleDrop}
          onSearchTextChange={importPsd.handleSearchTextChange}
          onLayerSelectionChange={importPsd.handleLayerSelectionChange}
          onSelectAllVisibleLayers={importPsd.handleSelectAllVisibleLayers}
          onLayerTargetTypeChange={importPsd.handleLayerTargetTypeChange}
          onImportLayers={importPsd.handleImportLayers}
        />

        <ImportCanvaDialog
          isOpen={view.isImportCanvaOpen}
          connectionStatus={importCanva.connectionStatus}
          designs={importCanva.designs}
          isLoadingDesigns={importCanva.isLoadingDesigns}
          isDesignsError={importCanva.isDesignsError}
          isFetchingNextPage={importCanva.isFetchingNextPage}
          loadMoreRef={importCanva.loadMoreRef}
          searchText={importCanva.searchText}
          hasSearchQuery={importCanva.hasSearchQuery}
          preparingDesignId={importCanva.preparingDesignId}
          parsedDesign={importCanva.parsedDesign}
          isImporting={importCanva.isImporting}
          layerSearchText={importCanva.layerSearchText}
          filteredLayers={importCanva.filteredLayers}
          selectedLayerIds={importCanva.selectedLayerIds}
          layerTargetTypes={importCanva.layerTargetTypes}
          selectedLayerCount={importCanva.selectedLayerCount}
          hasUnresolvedTargetType={importCanva.hasUnresolvedTargetType}
          areAllVisibleLayersSelected={importCanva.areAllVisibleLayersSelected}
          isSomeVisibleLayerSelected={importCanva.isSomeVisibleLayerSelected}
          onOpenChange={view.handleImportCanvaOpenChange}
          onSearchTextChange={importCanva.handleSearchTextChange}
          onConnect={importCanva.handleConnect}
          onSelectDesign={importCanva.handleSelectDesign}
          onChangeDesign={importCanva.handleChangeDesign}
          onLayerSearchTextChange={importCanva.handleLayerSearchTextChange}
          onLayerSelectionChange={importCanva.handleLayerSelectionChange}
          onSelectAllVisibleLayers={importCanva.handleSelectAllVisibleLayers}
          onLayerTargetTypeChange={importCanva.handleLayerTargetTypeChange}
          onImportLayers={importCanva.handleImportLayers}
        />

        <CreateFolderModal
          isOpen={view.isCreateFolderOpen}
          onClose={view.closeCreateFolderModal}
          onCreate={view.handleCreateFolder}
        />
      </div>

      <AssetSelectionFooter
        selection={bulkSelection}
        onDuplicate={handleDuplicateSelected}
        onDelete={handleDeleteSelected}
        move={{
          scope: 'folder',
          targets: bulkMoveTargets,
          onMove: bulkMoveOnMove,
          onAddLibrary: handleAddLibraryFromBulkMove,
        }}
      />
    </div>
  );
}
