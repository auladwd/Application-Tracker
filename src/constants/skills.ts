export const SUGGESTED_DEVOPS_SKILLS = [
  "Linux",
  "Bash",
  "Python",
  "AWS",
  "Azure",
  "GCP",
  "Docker",
  "Kubernetes",
  "Terraform",
  "Ansible",
  "Jenkins",
  "GitHub Actions",
  "GitLab CI",
  "Nginx",
  "Prometheus",
  "Grafana",
  "Argo CD",
  "Helm",
  "Networking",
  "MongoDB",
  "PostgreSQL",
] as const;

export const SKILL_PROFICIENCY_LEVELS = [
  "Beginner",
  "Intermediate",
  "Advanced",
  "Expert",
] as const;

export type SkillProficiency = (typeof SKILL_PROFICIENCY_LEVELS)[number];

export const INTERVIEW_QUESTION_TOPICS = [
  "Linux",
  "Networking",
  "Docker",
  "Kubernetes",
  "AWS",
  "Azure",
  "GCP",
  "Terraform",
  "Ansible",
  "Jenkins",
  "GitHub Actions",
  "CI/CD",
  "Monitoring",
  "Security",
  "Scripting",
  "System Design",
  "Behavioral",
  "Other",
] as const;

export const QUESTION_DIFFICULTIES = ["Easy", "Medium", "Hard"] as const;
