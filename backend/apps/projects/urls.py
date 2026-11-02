from django.urls import path
from .views import (
    ProjectListCreateView, ProjectDetailView, ProjectCloneView,
    ProjectTrashCollectionView, ProjectTrashActionView, ProjectCollaboratorsView, ProjectCollaboratorDetailView,
    ProjectOwnershipTransferView, FormSchemaView, PublishedFormSchemaView, FormDeployView, FormVersionListView,
    ProjectFormExportView, XlsformImportView
)

urlpatterns = [
    path('', ProjectListCreateView.as_view(), name='project-list-create'),
    path('trash/', ProjectTrashCollectionView.as_view(), name='project-trash-list'),
    path('trash/<str:pk>/', ProjectTrashActionView.as_view(), name='project-trash-action'),
    path('<str:pk>/', ProjectDetailView.as_view(), name='project-detail'),
    path('<str:pk>/clone/', ProjectCloneView.as_view(), name='project-clone'),
    path('<str:pk>/collaborators/', ProjectCollaboratorsView.as_view(), name='project-collaborators'),
    path('<str:pk>/collaborators/<str:collab_id>/', ProjectCollaboratorDetailView.as_view(), name='project-collaborator-detail'),
    path('<str:pk>/ownership/', ProjectOwnershipTransferView.as_view(), name='project-ownership-transfer'),
    path('<str:pk>/form/', FormSchemaView.as_view(), name='project-form-schema'),
    path('<str:pk>/form/published/', PublishedFormSchemaView.as_view(), name='project-form-published'),
    path('<str:pk>/form/deploy/', FormDeployView.as_view(), name='project-form-deploy'),
    path('<str:pk>/form/versions/', FormVersionListView.as_view(), name='project-form-versions'),
    path('<str:pk>/form/export/', ProjectFormExportView.as_view(), name='project-form-export'),
    path('<str:pk>/form/import-xlsform/', XlsformImportView.as_view(), name='project-form-import-xlsform'),
]

