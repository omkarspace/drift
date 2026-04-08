"use client";

import { useState, useEffect } from 'react';
import { api, ModelListResponse, ModelRegisterRequest, ModelRegisterResponse } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { 
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter 
} from '@/components/ui/dialog';
import { 
  Plus, Trash2, Brain, Cpu, Database, Activity, Clock, AlertCircle, CheckCircle, XCircle, Loader2 
} from 'lucide-react';


interface Model {
  model_id: string;
  name: string;
  version: string;
  model_type: string;
  framework: string;
  description: string;
  features: Array<{ name: string; description: string }>;
  classes: string[];
  metrics: Record<string, number>;
  registered_at: string;
  status: string;
  predictions_count: number;
}

export default function ModelsPage() {
  const [models, setModels] = useState<Model[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [registerError, setRegisterError] = useState<string | null>(null);
  
   // Form state
   const [formData, setFormData] = useState<ModelRegisterRequest>({
    name: '',
    version: '1.0.0',
    model_type: 'classification',
    framework: 'sklearn',
    description: '',
    features: [],
    classes: [],
    metrics: {},
    hf_repo_id: '',
    hf_token: '',
  });
  const [featureInput, setFeatureInput] = useState('');
  const [classInput, setClassInput] = useState('');

  // Helper to safely access arrays
  const formClasses = formData.classes ?? [];
  const formFeatures = formData.features ?? [];

  useEffect(() => {
    loadModels();
  }, []);

  const loadModels = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.listModels();
      setModels(response.models);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load models');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegistering(true);
    setRegisterError(null);
    
    try {
      const response = await api.registerModel(formData);
      setIsRegisterOpen(false);
      setFormData({
        name: '',
        version: '1.0.0',
        model_type: 'classification',
        framework: 'sklearn',
        description: '',
        features: [],
        classes: [],
        metrics: {},
      });
      loadModels();
    } catch (err) {
      setRegisterError(err instanceof Error ? err.message : 'Failed to register model');
    } finally {
      setRegistering(false);
    }
  };

  const handleDelete = async (modelId: string) => {
    if (!confirm('Are you sure you want to delete this model?')) return;
    
    try {
      await api.deleteModel(modelId);
      loadModels();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete model');
    }
  };

  const addFeature = () => {
    if (!featureInput.trim()) return;
    const [name, desc] = featureInput.split(':').map(s => s.trim());
    if (name) {
      setFormData(prev => ({
        ...prev,
        features: [...(prev.features || []), { name, description: desc || '' }]
      }));
      setFeatureInput('');
    }
  };

  const removeFeature = (index: number) => {
    setFormData(prev => ({
      ...prev,
      features: (prev.features || []).filter((_, i) => i !== index)
    }));
  };

  const addClass = () => {
    if (!classInput.trim()) return;
    setFormData(prev => ({
      ...prev,
      classes: [...(prev.classes || []), classInput.trim()]
    }));
    setClassInput('');
  };

  const removeClass = (index: number) => {
    setFormData(prev => ({
      ...prev,
      classes: (prev.classes || []).filter((_, i) => i !== index)
    }));
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'registered':
        return <Badge variant="default" className="bg-cyan-500/20 text-cyan-400 border-cyan-500/30">Registered</Badge>;
      case 'active':
        return <Badge variant="default" className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30">Active</Badge>;
      case 'deprecated':
        return <Badge variant="default" className="bg-amber-500/20 text-amber-400 border-amber-500/30">Deprecated</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getModelTypeIcon = (type: string) => {
    switch (type) {
      case 'classification':
        return <Brain className="w-5 h-5 text-cyan-400" />;
      case 'regression':
        return <Activity className="w-5 h-5 text-violet-400" />;
      case 'clustering':
        return <Database className="w-5 h-5 text-emerald-400" />;
      default:
        return <Cpu className="w-5 h-5 text-slate-400" />;
    }
  };

  return (
    <div className="w-full">
      <div className="w-full max-w-[1600px] mx-auto py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 mb-10">
          <div>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight gradient-text mb-2">Model Registry</h1>
            <p className="text-sm text-muted-foreground uppercase tracking-widest font-bold">Fleet Observability</p>
          </div>
          
          <div className="flex flex-wrap items-center gap-4">
            <div className="glass-strong rounded-2xl border border-border/30 p-4 transition-all hover:border-primary/20 cursor-default min-w-[140px]">
              <p className="text-[10px] font-black uppercase text-muted-foreground tracking-tighter mb-1">Total Assets</p>
              <p className="text-2xl font-black">{models.length}</p>
            </div>
            <div className="glass-strong rounded-2xl border border-border/30 p-4 transition-all hover:border-primary/20 cursor-default min-w-[140px]">
              <p className="text-[10px] font-black uppercase text-muted-foreground tracking-tighter mb-1">Active Alerts</p>
              <p className="text-2xl font-black text-rose-500">2</p>
            </div>
            <div className="glass-strong rounded-2xl border border-border/30 p-4 transition-all hover:border-primary/20 cursor-default min-w-[140px]">
              <p className="text-[10px] font-black uppercase text-muted-foreground tracking-tighter mb-1">Fleet Health</p>
              <p className="text-2xl font-black text-emerald-500">92%</p>
            </div>
          </div>
          
          <Dialog open={isRegisterOpen} onOpenChange={setIsRegisterOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold">
                <Plus className="w-4 h-4 mr-2" />
                Add Model
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-card border-border text-foreground w-[95vw] max-w-2xl max-h-[90vh] overflow-y-auto sm:max-h-[80vh]">
              <DialogHeader>
                <DialogTitle className="text-xl">Register New Model</DialogTitle>
                <DialogDescription className="text-muted-foreground">
                  Add your ML model to the monitoring platform
                </DialogDescription>
              </DialogHeader>
              
              <form onSubmit={handleRegister} className="space-y-4">
                {registerError && (
                  <div className="p-3 bg-destructive/10 border border-destructive/30 rounded-lg text-destructive text-sm">
                    <AlertCircle className="w-4 h-4 inline mr-2" />
                    {registerError}
                  </div>
                )}
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Model Name *</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="e.g., Customer Churn Predictor"
                      required
                      className="bg-muted border-border"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="version">Version *</Label>
                    <Input
                      id="version"
                      value={formData.version}
                      onChange={(e) => setFormData(prev => ({ ...prev, version: e.target.value }))}
                      placeholder="e.g., 1.0.0"
                      required
                      className="bg-muted border-border"
                    />
                  </div>
                </div>
                
                 <div className="grid grid-cols-2 gap-4">
                   <div className="space-y-2">
                     <Label htmlFor="model_type">Model Type *</Label>
                     <Select 
                       value={formData.model_type}
                       onValueChange={(value) => setFormData(prev => ({ ...prev, model_type: value }))}
                     >
                       <SelectTrigger className="bg-muted border-border">
                         <SelectValue />
                       </SelectTrigger>
                       <SelectContent className="bg-muted border-border">
                         <SelectItem value="classification">Classification</SelectItem>
                         <SelectItem value="regression">Regression</SelectItem>
                         <SelectItem value="clustering">Clustering</SelectItem>
                       </SelectContent>
                     </Select>
                   </div>
                   
                   <div className="space-y-2">
                     <Label htmlFor="framework">Framework</Label>
                     <Select 
                       value={formData.framework}
                       onValueChange={(value) => setFormData(prev => ({ ...prev, framework: value }))}
                     >
                       <SelectTrigger className="bg-muted border-border">
                         <SelectValue />
                       </SelectTrigger>
                       <SelectContent className="bg-muted border-border">
                         <SelectItem value="sklearn">Scikit-learn</SelectItem>
                         <SelectItem value="xgboost">XGBoost</SelectItem>
                         <SelectItem value="lightgbm">LightGBM</SelectItem>
                         <SelectItem value="pytorch">PyTorch</SelectItem>
                         <SelectItem value="tensorflow">TensorFlow</SelectItem>
                         <SelectItem value="huggingface">Hugging Face</SelectItem>
                       </SelectContent>
                     </Select>
                   </div>
                 </div>
                
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Describe what your model does..."
                    className="bg-muted border-border"
                  />
                </div>
                
                {/* Features */}
                <div className="space-y-2">
                  <Label>Input Features</Label>
                  <div className="flex gap-2">
                    <Input
                      value={featureInput}
                      onChange={(e) => setFeatureInput(e.target.value)}
                      placeholder="feature_name: description (optional)"
                      className="bg-muted border-border"
                      onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addFeature())}
                    />
                    <Button type="button" onClick={addFeature} variant="outline" className="border-border">
                      Add
                    </Button>
                  </div>
                  {formFeatures.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {formFeatures.map((feature, index) => (
                        <Badge key={index} variant="outline" className="border-border bg-muted/50">
                          {feature.name}
                          <button
                            type="button"
                            aria-label={`Remove feature ${feature.name}`}
                            onClick={() => removeFeature(index)}
                            className="ml-2 min-w-[44px] min-h-[44px] flex items-center justify-center hover:text-destructive rounded"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
                
                 {/* Classes (for classification) */}
                 {formData.model_type === 'classification' && (
                   <div className="space-y-2">
                     <Label>Class Labels</Label>
                     <div className="flex gap-2">
                       <Input
                         value={classInput}
                         onChange={(e) => setClassInput(e.target.value)}
                         placeholder="e.g., positive, negative"
                         className="bg-muted border-border"
                         onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addClass())}
                       />
                       <Button type="button" onClick={addClass} variant="outline" className="border-border">
                         Add
                       </Button>
                     </div>
                     {formClasses.length > 0 && (
                       <div className="flex flex-wrap gap-2 mt-2">
                         {formClasses.map((cls, index) => (
                            <Badge key={index} variant="outline" className="border-primary/30 bg-primary/10">
                             {cls}
                             <button
                               type="button"
                               aria-label={`Remove class ${cls}`}
                               onClick={() => removeClass(index)}
                               className="ml-2 min-w-[44px] min-h-[44px] flex items-center justify-center hover:text-destructive rounded"
                             >
                               <XCircle className="w-4 h-4" />
                             </button>
                           </Badge>
                         ))}
                       </div>
                     )}
                   </div>
                 )}
                 
                 {/* Hugging Face specific fields */}
                 {formData.framework === 'huggingface' && (
                   <div className="space-y-2">
                     <Label htmlFor="hf_repo_id">Hugging Face Repository ID *</Label>
                     <Input
                       id="hf_repo_id"
                       value={formData.hf_repo_id}
                       onChange={(e) => setFormData(prev => ({ ...prev, hf_repo_id: e.target.value }))}
                       placeholder="e.g., bert-base-uncased or microsoft/resnet-50"
                       required
                       className="bg-muted border-border"
                     />
                   </div>
                 )}
                 
                 {/* Hugging Face token (optional) */}
                 {formData.framework === 'huggingface' && (
                   <div className="space-y-2">
                     <Label htmlFor="hf_token">Hugging Face Token (for private repos)</Label>
                     <Input
                       id="hf_token"
                       type="password"
                       value={formData.hf_token}
                       onChange={(e) => setFormData(prev => ({ ...prev, hf_token: e.target.value }))}
                       placeholder="Enter your HF token for accessing private models"
                       className="bg-muted border-border"
                     />
                   </div>
                 )}
                
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setIsRegisterOpen(false)} className="border-border">
                    Cancel
                  </Button>
                   <Button type="submit" disabled={registering} className="bg-primary hover:bg-primary/90 text-primary-foreground">
                     {registering ? (
                       <>
                         <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                         Registering...
                       </>
                     ) : (
                       'Register Model'
                     )}
                   </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
        
        {/* Error State */}
        {error && (
          <div className="p-4 bg-destructive/10 border border-destructive/30 rounded-lg text-destructive mb-6">
            <AlertCircle className="w-5 h-5 inline mr-2" />
            {error}
            <Button 
              variant="link" 
              onClick={loadModels}
              className="text-destructive ml-2"
            >
              Try Again
            </Button>
          </div>
        )}
        
        {/* Loading State */}
        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} 
                className="premium-card glass-mild h-[320px] animate-pulse p-6 space-y-4"
                style={{ animationDelay: `${i * 100}ms` }}
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-muted/40" />
                  <div className="space-y-2 flex-1">
                    <div className="h-4 w-1/2 bg-muted/40 rounded" />
                    <div className="h-3 w-1/3 bg-muted/40 rounded" />
                  </div>
                </div>
                <div className="h-24 w-full bg-muted/40 rounded-xl" />
                <div className="h-3 w-1/4 bg-muted/40 rounded" />
                <div className="flex gap-2 pt-4">
                  <div className="h-6 w-16 bg-muted/40 rounded-full" />
                  <div className="h-6 w-16 bg-muted/40 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        )}
        
        {/* Empty State */}
        {!loading && !error && models.length === 0 && (
          <Card className="bg-card/50 border-border/50">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Brain className="w-16 h-16 text-muted-foreground mb-4" />
              <h3 className="text-xl font-semibold text-foreground mb-2">No Models Registered</h3>
              <p className="text-muted-foreground text-center mb-6">
                Add your first ML model to start monitoring for drift and performance issues.
              </p>
              <Button onClick={() => setIsRegisterOpen(true)} className="bg-primary hover:bg-primary/90 text-primary-foreground">
                <Plus className="w-4 h-4 mr-2" />
                Register Your First Model
              </Button>
            </CardContent>
          </Card>
        )}
        
        {/* Model Grid */}
        {!loading && !error && models.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {models.map((model, idx) => (
              <Card key={model.model_id} 
                className="premium-card glass-strong hover:border-primary/30 transition-all duration-300 group animate-fade-in-up"
                style={{ animationDelay: `${idx * 100}ms` }}
              >
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-4">
                      <div className="p-2.5 rounded-xl bg-muted/40 border border-border/20">
                        {getModelTypeIcon(model.model_type)}
                      </div>
                      <div>
                        <CardTitle className="text-foreground text-lg font-bold">{model.name}</CardTitle>
                        <CardDescription className="text-muted-foreground/70">
                          v{model.version} • {model.framework.toUpperCase()}
                        </CardDescription>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {model.description && (
                    <p className="text-muted-foreground/80 text-sm leading-relaxed line-clamp-2">{model.description}</p>
                  )}
                  
                  <div className="flex items-center gap-2">
                    {getStatusBadge(model.status)}
                  </div>

                  {/* Features */}
                  <div>
                    <h4 className="text-[10px] font-bold text-muted-foreground/50 uppercase tracking-widest mb-2">Feature Set</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {model.features.slice(0, 3).map((feature, idx) => (
                        <Badge key={idx} variant="outline" className="text-[10px] font-medium border-border/40 bg-muted/20">
                          {feature.name}
                        </Badge>
                      ))}
                      {model.features.length > 3 && (
                        <Badge variant="outline" className="text-[10px] border-border/40 bg-muted/20">
                          +{model.features.length - 3}
                        </Badge>
                      )}
                    </div>
                  </div>
                  
                  {/* Stats */}
                  <div className="flex items-center justify-between pt-4 border-t border-border/10 mt-2">
                    <div className="flex items-center gap-4 text-xs font-medium text-muted-foreground/60">
                      <span className="flex items-center gap-1.5">
                        <Activity className="w-3.5 h-3.5" />
                        {model.predictions_count} reqs
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        {new Date(model.registered_at).toLocaleDateString()}
                      </span>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete model ${model.name}`}
                      onClick={() => handleDelete(model.model_id)}
                      className="opacity-0 group-hover:opacity-100 transition-opacity h-8 w-8 text-rose-400 hover:text-rose-500 hover:bg-rose-500/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
        
        {/* How it works */}
        <div className="mt-10 sm:mt-12">
          <h2 className="text-lg sm:text-xl font-semibold text-foreground mb-4 sm:mb-6">How to Add Your ML Model</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
            <Card className="bg-card/30 border-border/50">
              <CardContent className="pt-6">
                <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center mb-4">
                  <span className="text-primary font-bold">1</span>
                </div>
                <h3 className="text-foreground font-semibold mb-2">Register Your Model</h3>
                <p className="text-muted-foreground text-sm">
                  Add your model details including name, version, features, and classes using the form above.
                </p>
              </CardContent>
            </Card>
            
            <Card className="bg-card/30 border-border/50">
              <CardContent className="pt-6">
                <div className="w-10 h-10 rounded-full bg-secondary/20 flex items-center justify-center mb-4">
                  <span className="text-secondary font-bold">2</span>
                </div>
                <h3 className="text-foreground font-semibold mb-2">Send Predictions</h3>
                <p className="text-muted-foreground text-sm">
                  Call the /predict endpoint with your model's input features. The platform will track each prediction.
                </p>
              </CardContent>
            </Card>
            
            <Card className="bg-card/30 border-border/50">
              <CardContent className="pt-6">
                <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center mb-4">
                  <span className="text-green-500 font-bold">3</span>
                </div>
                <h3 className="text-foreground font-semibold mb-2">Monitor & Detect Drift</h3>
                <p className="text-muted-foreground text-sm">
                  View dashboards, check drift scores, and get alerts when your model's data distribution changes.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}